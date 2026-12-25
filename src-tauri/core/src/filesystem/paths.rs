//! Validação de caminhos: tudo o que chega do frontend, da IA ou da base de dados passa por aqui.
use crate::errors::{AppError, Result, err};
use std::path::{Component, Path, PathBuf};

/// Caminho relativo a `root`, só com componentes normais.
pub fn relative(root: &Path, path: &Path) -> Result<PathBuf> {
    let rel = path.strip_prefix(root).map_err(|_| AppError::new("path_outside_root", "fora da raiz autorizada"))?;
    if rel.components().any(|c| !matches!(c, Component::Normal(_))) {
        return err("path_outside_root", "componente não permitido");
    }
    Ok(rel.to_path_buf())
}

/// Resolve um caminho existente e confirma que continua dentro de uma das raízes. Recusa symlinks em qualquer componente.
pub fn within(roots: &[PathBuf], path: &Path) -> Result<PathBuf> {
    if !path.is_absolute() || path.components().any(|c| matches!(c, Component::ParentDir | Component::CurDir)) {
        return err("path_invalid", "caminho não absoluto ou com travessia");
    }
    let real = std::fs::canonicalize(path)?;
    let parent = path.parent().ok_or_else(|| AppError::code("path_invalid"))?;
    let expected = std::fs::canonicalize(parent)?.join(path.file_name().unwrap_or_default());
    if std::fs::symlink_metadata(&expected)?.file_type().is_symlink() {
        return err("symlink", "o caminho é um symlink");
    }
    if roots.iter().any(|r| real.starts_with(r)) { Ok(real) } else { err("path_outside_root", "fora das localizações autorizadas") }
}

pub fn overlaps(a: &Path, b: &Path) -> bool {
    a.starts_with(b) || b.starts_with(a)
}
