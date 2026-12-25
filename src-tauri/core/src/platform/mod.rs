//! Fronteira com o sistema operativo. O resto do núcleo só conhece este trait.
#[cfg(target_os = "macos")]
mod macos;
#[cfg(not(target_os = "macos"))]
mod unsupported;

use crate::errors::Result;
use crate::filesystem::mover::{Hooks, MoveOutcome, MoveRequest};
use std::path::{Path, PathBuf};
use std::sync::Arc;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum FileKind {
    File,
    Dir,
    Symlink,
    Other,
}

/// Metadados lidos sem seguir symlinks.
#[derive(Debug, Clone)]
pub struct FsMeta {
    pub kind: FileKind,
    pub size: u64,
    pub allocated: u64,
    pub dev: u64,
    pub ino: u64,
    pub nlink: u64,
    pub mtime_ns: i64,
    pub created: Option<std::time::SystemTime>,
    pub modified: Option<std::time::SystemTime>,
    pub accessed: Option<std::time::SystemTime>,
    /// Última alteração registada pelo próprio sistema (ctime); ao contrário da de modificação, nenhuma aplicação a escolhe.
    pub changed: Option<std::time::SystemTime>,
    /// Oculto por atributo do sistema (não apenas pelo ponto inicial).
    pub hidden_flag: bool,
    /// Bloqueado/imutável.
    pub locked: bool,
    /// Conteúdo apenas na nuvem: ler provocaria uma transferência.
    pub dataless: bool,
}
impl FsMeta {
    pub fn identity(&self) -> Identity {
        Identity { dev: self.dev, ino: self.ino, size: self.size, mtime_ns: self.mtime_ns }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Identity {
    pub dev: u64,
    pub ino: u64,
    pub size: u64,
    pub mtime_ns: i64,
}

impl Identity {
    /// O mesmo ficheiro, intacto, mesmo que o disco tenha voltado a ser ligado: o `dev` muda a cada montagem.
    pub fn same_file(&self, o: &Identity) -> bool {
        Identity { dev: o.dev, ..*self } == *o
    }
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct VolumeInfo {
    pub mount_point: String,
    pub total: u64,
    pub available: u64,
}

pub trait SecretStore: Send + Sync {
    /// Diz se existe, sem ler o conteúdo: ler pode levar o sistema a pedir a palavra-passe.
    fn has(&self, account: &str) -> Result<bool>;
    fn get(&self, account: &str) -> Result<Option<String>>;
    fn set(&self, account: &str, secret: &str) -> Result<()>;
    fn delete(&self, account: &str) -> Result<()>;
}

pub trait Platform: Send + Sync {
    fn metadata(&self, path: &Path) -> Result<FsMeta>;
    /// Move sem nunca substituir o destino.
    fn move_file(&self, req: &MoveRequest, hooks: &dyn Hooks) -> Result<MoveOutcome>;
    /// O volume desta pasta permite mover sem nunca substituir. Não escreve nada para o saber.
    fn exclusive_rename(&self, dir: &Path) -> bool;
    /// Remove uma entrada só se ainda tiver a identidade indicada (conclusão de uma movimentação entre volumes).
    fn remove_verified(&self, root: &Path, path: &Path, expected: Identity) -> Result<()>;
    /// Outro processo tem o ficheiro aberto. `None` se não for possível saber.
    fn in_use(&self, path: &Path) -> Option<bool>;
    fn is_alias(&self, path: &Path) -> bool;
    fn special_dir(&self, kind: &str) -> Option<PathBuf>;
    fn home(&self) -> Option<PathBuf>;
    /// Pastas do sistema que nunca podem ser organizadas.
    fn critical_dirs(&self) -> Vec<PathBuf>;
    fn volume(&self, path: &Path) -> Result<VolumeInfo>;
    fn open(&self, path: &Path) -> Result<()>;
    fn reveal(&self, path: &Path) -> Result<()>;
    fn quick_look(&self, path: &Path) -> Result<()>;
    /// Miniatura PNG gerada pelo sistema, dentro de `tmp`.
    fn thumbnail(&self, path: &Path, tmp: &Path) -> Option<Vec<u8>>;
    /// Envia para o Lixo do sistema, de onde o utilizador pode repor. Nunca elimina.
    fn trash(&self, path: &Path) -> Result<()>;
    fn open_privacy_settings(&self) -> Result<()>;
    fn on_battery(&self) -> Option<bool>;
    fn os_version(&self) -> String;
    fn locale(&self) -> String;
    fn secrets(&self) -> Arc<dyn SecretStore>;
}

pub fn current() -> Arc<dyn Platform> {
    #[cfg(target_os = "macos")]
    return Arc::new(macos::MacOs);
    #[cfg(not(target_os = "macos"))]
    return Arc::new(unsupported::Unsupported);
}
