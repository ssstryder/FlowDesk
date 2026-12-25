//! Gestor de tarefas: fila, concorrência limitada, pausa e cancelamento cooperativo em pontos seguros.
use crate::domain::{new_id, now};
use crate::engine::Engine;
use crate::errors::{AppError, Result, err};
use crate::filesystem::paths;
use parking_lot::{Condvar, Mutex};
use std::collections::VecDeque;
use std::path::PathBuf;
use std::sync::Arc;
use std::time::{Duration, Instant};

crate::ipc! {
    struct Task {
        id: String, kind: String, state: String, location_id: Option<String>, stage: String, processed: u64, total: Option<u64>, started_at: Option<String>, finished_at: Option<String>,
        elapsed_ms: u64, eta_ms: Option<u64>, error_count: u64, error: Option<AppError>, can_pause: bool, can_cancel: bool, result_id: Option<String>,
    }
}

#[derive(PartialEq, Clone, Copy)]
enum Control {
    Run,
    Pause,
    Cancel,
}
struct Inner {
    task: Task,
    control: Control,
    started: Option<Instant>,
    /// Início da etapa atual, para estimar apenas com dados reais dessa etapa.
    stage_started: Instant,
    last_emit: Instant,
}
struct Handle {
    inner: Mutex<Inner>,
    wake: Condvar,
}
#[derive(Default)]
pub struct TaskManager {
    list: Mutex<VecDeque<Arc<Handle>>>,
    running: Mutex<usize>,
    slot: Condvar,
    locks: Mutex<Vec<PathBuf>>,
    unlocked: Condvar,
    closing: std::sync::atomic::AtomicBool,
}

pub struct TaskCtx {
    pub engine: Arc<Engine>,
    handle: Arc<Handle>,
}

fn terminal(s: &str) -> bool {
    matches!(s, "completed" | "cancelled" | "failed" | "recoveryRequired")
}

impl TaskCtx {
    fn emit(&self, i: &mut Inner, force: bool) {
        if !force && i.last_emit.elapsed() < Duration::from_millis(100) {
            return;
        }
        i.last_emit = Instant::now();
        i.task.elapsed_ms = i.started.map_or(0, |s| s.elapsed().as_millis() as u64);
        let t = &mut i.task;
        let spent = i.stage_started.elapsed().as_millis() as u64;
        t.eta_ms = match t.total {
            Some(total) if t.processed > 0 && spent > 1500 && total >= t.processed => Some(spent * (total - t.processed) / t.processed),
            _ => None,
        };
        self.engine.emit("task:update", &*t);
    }
    pub fn stage(&self, stage: &str, total: Option<u64>) {
        let mut i = self.handle.inner.lock();
        i.task.stage = stage.into();
        i.task.processed = 0;
        i.task.total = total;
        i.stage_started = Instant::now();
        self.emit(&mut i, true);
    }
    pub fn progress(&self, processed: u64) {
        let mut i = self.handle.inner.lock();
        i.task.processed = processed;
        self.emit(&mut i, false);
    }
    pub fn add_error(&self) {
        self.handle.inner.lock().task.error_count += 1;
    }
    pub fn result(&self, id: &str) {
        self.handle.inner.lock().task.result_id = Some(id.into());
    }
    /// Ponto seguro: espera se estiver em pausa e falha com `cancelled` se a tarefa foi cancelada.
    pub fn checkpoint(&self) -> Result<()> {
        let mut i = self.handle.inner.lock();
        while i.control == Control::Pause {
            if i.task.state != "paused" {
                i.task.state = "paused".into();
                self.emit(&mut i, true);
            }
            self.handle.wake.wait(&mut i);
        }
        if i.control == Control::Cancel {
            return Err(AppError::code("cancelled"));
        }
        if i.task.state == "paused" {
            i.task.state = "running".into();
            self.emit(&mut i, true);
        }
        Ok(())
    }
}

/// Reserva de árvores de diretórios; liberta ao sair de âmbito.
pub struct TreeLock<'a>(&'a TaskManager, Vec<PathBuf>);
impl Drop for TreeLock<'_> {
    fn drop(&mut self) {
        let mut l = self.0.locks.lock();
        for p in &self.1 {
            if let Some(i) = l.iter().position(|x| x == p) {
                l.swap_remove(i);
            }
        }
        self.0.unlocked.notify_all();
    }
}

impl TaskManager {
    /// Impede que duas operações alterem a mesma árvore ao mesmo tempo. `wait` recebe cancelamentos enquanto espera.
    pub fn lock_trees(&self, mut roots: Vec<PathBuf>, wait: Option<&TaskCtx>) -> Result<TreeLock<'_>> {
        roots.sort();
        roots.dedup();
        let mut l = self.locks.lock();
        while l.iter().any(|x| roots.iter().any(|r| paths::overlaps(x, r))) {
            let Some(ctx) = wait else { return err("task_busy", "outra tarefa está a usar esta pasta") };
            self.unlocked.wait_for(&mut l, Duration::from_millis(300));
            ctx.checkpoint()?;
        }
        l.extend(roots.iter().cloned());
        Ok(TreeLock(self, roots))
    }

    /// Reserva tudo: nenhuma tarefa, undo, extração ou recuperação pode estar a decorrer nem começar entretanto.
    pub fn exclusive(&self) -> Result<TreeLock<'_>> {
        let l = self.lock_trees(vec![PathBuf::from("/")], None)?;
        if self.active() > 0 { Err(AppError::code("task_busy")) } else { Ok(l) }
    }
    pub fn busy(&self) -> bool {
        self.active() > 0 || !self.locks.lock().is_empty()
    }
    /// A aplicação está a terminar: as operações longas param no próximo ponto seguro.
    pub fn check_open(&self) -> Result<()> {
        if self.closing.load(std::sync::atomic::Ordering::Relaxed) { Err(AppError::code("cancelled")) } else { Ok(()) }
    }
    pub fn list(&self) -> Vec<Task> {
        self.list.lock().iter().map(|h| h.inner.lock().task.clone()).collect()
    }
    pub fn active(&self) -> usize {
        self.list().iter().filter(|t| !terminal(&t.state)).count()
    }
    /// Já existe uma tarefa ativa deste tipo para esta localização.
    pub fn is_active(&self, kinds: &[&str], location: Option<&str>) -> bool {
        self.list().iter().any(|t| !terminal(&t.state) && kinds.contains(&t.kind.as_str()) && t.location_id.as_deref() == location)
    }
    fn control(&self, id: &str, c: Control) -> Result<()> {
        let l = self.list.lock();
        let h = l.iter().find(|h| h.inner.lock().task.id == id).ok_or_else(|| AppError::code("not_found"))?;
        let mut i = h.inner.lock();
        if terminal(&i.task.state) {
            return Ok(());
        }
        i.control = c;
        h.wake.notify_all();
        self.slot.notify_all();
        Ok(())
    }
    pub fn pause(&self, id: &str) -> Result<()> {
        self.control(id, Control::Pause)
    }
    pub fn resume(&self, id: &str) -> Result<()> {
        self.control(id, Control::Run)
    }
    pub fn cancel(&self, id: &str) -> Result<()> {
        self.control(id, Control::Cancel)
    }
    /// Pede o fim de todas as tarefas e espera que cheguem a um ponto seguro.
    pub fn shutdown(&self, max: Duration) {
        self.closing.store(true, std::sync::atomic::Ordering::Relaxed);
        for t in self.list() {
            let _ = self.cancel(&t.id);
        }
        let start = Instant::now();
        while self.busy() && start.elapsed() < max {
            std::thread::sleep(Duration::from_millis(25));
        }
    }

    pub fn spawn(engine: &Arc<Engine>, kind: &str, location: Option<&str>, f: impl FnOnce(&TaskCtx) -> Result<()> + Send + 'static) -> String {
        let id = new_id();
        let task = Task {
            id: id.clone(),
            kind: kind.into(),
            state: "queued".into(),
            location_id: location.map(String::from),
            stage: "queued".into(),
            processed: 0,
            total: None,
            started_at: None,
            finished_at: None,
            elapsed_ms: 0,
            eta_ms: None,
            error_count: 0,
            error: None,
            can_pause: kind != "backup" && kind != "recovery",
            can_cancel: true,
            result_id: None,
        };
        let n = Instant::now();
        let handle = Arc::new(Handle { inner: Mutex::new(Inner { task, control: Control::Run, started: None, stage_started: n, last_emit: n }), wake: Condvar::new() });
        {
            let mut l = engine.tasks.list.lock();
            l.push_front(handle.clone());
            // Mantém as 50 mais recentes, sem descartar tarefas ativas.
            while l.len() > 50 && l.back().is_some_and(|h| terminal(&h.inner.lock().task.state)) {
                l.pop_back();
            }
        }
        let ctx = TaskCtx { engine: engine.clone(), handle };
        std::thread::Builder::new().name(format!("fd-{kind}")).spawn(move || ctx.run(f)).expect("criar thread");
        id
    }
}

impl TaskCtx {
    fn run(self, f: impl FnOnce(&TaskCtx) -> Result<()>) {
        self.emit(&mut self.handle.inner.lock(), true);
        let m = &self.engine.tasks;
        let acquired = {
            let mut r = m.running.lock();
            loop {
                if self.handle.inner.lock().control == Control::Cancel {
                    break false;
                }
                let s = self.engine.settings();
                let max = if s.performance.on_battery == "reduce" && self.engine.on_battery() { 1 } else { s.performance.max_concurrent_tasks };
                if *r < max {
                    *r += 1;
                    break true;
                }
                m.slot.wait_for(&mut r, Duration::from_millis(500));
            }
        };
        let result = if acquired {
            {
                let mut i = self.handle.inner.lock();
                i.started = Some(Instant::now());
                i.task.state = "running".into();
                i.task.started_at = Some(now());
                self.emit(&mut i, true);
            }
            let r = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| f(&self))).unwrap_or_else(|_| err("internal", "falha inesperada na tarefa"));
            *m.running.lock() -= 1;
            m.slot.notify_all();
            r
        } else {
            Err(AppError::code("cancelled"))
        };
        let mut i = self.handle.inner.lock();
        i.task.finished_at = Some(now());
        i.task.state = match &result {
            Ok(()) => "completed",
            Err(e) if e.is("cancelled") => "cancelled",
            Err(e) if e.is("interrupted") => "recoveryRequired",
            Err(e) => {
                tracing::error!(kind = %i.task.kind, code = %e.code, detail = %e.message, "tarefa falhou");
                "failed"
            }
        }
        .into();
        if i.task.state == "completed" {
            i.task.stage = "done".into();
        }
        i.task.error = result.err().filter(|e| !e.is("cancelled"));
        self.emit(&mut i, true);
    }
}
