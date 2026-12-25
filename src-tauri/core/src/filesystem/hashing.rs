//! Hashing BLAKE3 em streaming.
use crate::errors::Result;
use std::io::{Read, Seek, SeekFrom};
use std::path::Path;

const EDGE: u64 = 64 * 1024;

/// Hash completo; `tick` corre a cada bloco e pode cancelar.
pub fn full(reader: &mut impl Read, tick: &mut dyn FnMut(u64) -> Result<()>) -> Result<String> {
    let mut h = blake3::Hasher::new();
    let mut buf = vec![0u8; 1 << 20];
    loop {
        let n = reader.read(&mut buf)?;
        if n == 0 {
            return Ok(h.finalize().to_hex().to_string());
        }
        h.update(&buf[..n]);
        tick(n as u64)?;
    }
}
pub fn full_path(path: &Path, tick: &mut dyn FnMut(u64) -> Result<()>) -> Result<String> {
    full(&mut std::fs::File::open(path)?, tick)
}
/// Impressão rápida: início e fim do ficheiro. Só serve para excluir candidatos, nunca para os confirmar.
pub fn edges(path: &Path, size: u64) -> Result<String> {
    let mut f = std::fs::File::open(path)?;
    let mut h = blake3::Hasher::new();
    let mut buf = Vec::new();
    (&mut f).take(EDGE).read_to_end(&mut buf)?;
    h.update(&buf);
    if size > EDGE * 2 {
        f.seek(SeekFrom::End(-(EDGE as i64)))?;
        buf.clear();
        f.take(EDGE).read_to_end(&mut buf)?;
        h.update(&buf);
    }
    Ok(h.finalize().to_hex().to_string())
}
