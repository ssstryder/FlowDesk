//! Erro único da aplicação: um código estável, traduzido pelo frontend, e detalhe técnico sem segredos.
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, thiserror::Error)]
#[error("{code}: {message}")]
pub struct AppError {
    pub code: String,
    pub message: String,
}

pub type Result<T> = std::result::Result<T, AppError>;

impl AppError {
    pub fn new(code: &str, message: impl std::fmt::Display) -> Self {
        Self { code: code.into(), message: message.to_string() }
    }
    pub fn code(code: &str) -> Self {
        Self::new(code, "")
    }
    pub fn is(&self, code: &str) -> bool {
        self.code == code
    }
}

pub fn err<T>(code: &str, message: impl std::fmt::Display) -> Result<T> {
    Err(AppError::new(code, message))
}

impl From<std::io::Error> for AppError {
    fn from(e: std::io::Error) -> Self {
        use std::io::ErrorKind as K;
        let code = match e.kind() {
            K::PermissionDenied => "permission_denied",
            K::NotFound => "file_missing",
            K::AlreadyExists => "destination_exists",
            K::StorageFull | K::QuotaExceeded => "no_space",
            _ => "io_error",
        };
        Self::new(code, e)
    }
}
#[cfg(unix)]
impl From<rustix::io::Errno> for AppError {
    fn from(e: rustix::io::Errno) -> Self {
        if e == rustix::io::Errno::LOOP {
            return Self::new("symlink", "symlink no caminho");
        }
        std::io::Error::from(e).into()
    }
}
impl From<rusqlite::Error> for AppError {
    fn from(e: rusqlite::Error) -> Self {
        match e {
            rusqlite::Error::QueryReturnedNoRows => Self::new("not_found", "registo inexistente"),
            e => Self::new("db_error", e),
        }
    }
}
impl From<serde_json::Error> for AppError {
    fn from(e: serde_json::Error) -> Self {
        Self::new("invalid_input", e)
    }
}
