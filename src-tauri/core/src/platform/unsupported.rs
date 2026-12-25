//! Ponto de partida para o adaptador Windows: recusa tudo o que ainda não tem implementação segura.
use super::*;
use crate::errors::{AppError, err};

pub struct Unsupported;
struct NoSecrets;
impl SecretStore for NoSecrets {
    fn has(&self, _: &str) -> Result<bool> {
        Ok(false)
    }
    fn get(&self, _: &str) -> Result<Option<String>> {
        Ok(None)
    }
    fn set(&self, _: &str, _: &str) -> Result<()> {
        err("unsupported", "credenciais")
    }
    fn delete(&self, _: &str) -> Result<()> {
        Ok(())
    }
}
fn no<T>() -> Result<T> {
    Err(AppError::new("unsupported", "plataforma ainda não suportada"))
}

impl Platform for Unsupported {
    fn metadata(&self, _: &Path) -> Result<FsMeta> {
        no()
    }
    fn move_file(&self, _: &MoveRequest, _: &dyn Hooks) -> Result<MoveOutcome> {
        no()
    }
    fn exclusive_rename(&self, _: &Path) -> bool {
        false
    }
    fn remove_verified(&self, _: &Path, _: &Path, _: Identity) -> Result<()> {
        no()
    }
    fn in_use(&self, _: &Path) -> Option<bool> {
        None
    }
    fn is_alias(&self, _: &Path) -> bool {
        false
    }
    fn special_dir(&self, _: &str) -> Option<PathBuf> {
        None
    }
    fn home(&self) -> Option<PathBuf> {
        std::env::home_dir()
    }
    fn critical_dirs(&self) -> Vec<PathBuf> {
        vec![]
    }
    fn volume(&self, _: &Path) -> Result<VolumeInfo> {
        no()
    }
    fn open(&self, _: &Path) -> Result<()> {
        no()
    }
    fn reveal(&self, _: &Path) -> Result<()> {
        no()
    }
    fn quick_look(&self, _: &Path) -> Result<()> {
        no()
    }
    fn thumbnail(&self, _: &Path, _: &Path) -> Option<Vec<u8>> {
        None
    }
    fn trash(&self, _: &Path) -> Result<()> {
        no()
    }
    fn open_privacy_settings(&self) -> Result<()> {
        no()
    }
    fn on_battery(&self) -> Option<bool> {
        None
    }
    fn os_version(&self) -> String {
        std::env::consts::OS.into()
    }
    fn locale(&self) -> String {
        "en".into()
    }
    fn secrets(&self) -> Arc<dyn SecretStore> {
        Arc::new(NoSecrets)
    }
}
