//! Duração de vídeo lida apenas do cabeçalho, sem descodificar nada. Cobre MP4/MOV, Matroska/WebM e AVI.
use super::content::Extracted;
use std::fs::File;
use std::io::{Read, Seek, SeekFrom};
use std::path::Path;

/// Limites contra ficheiros malformados.
const MAX_ELEMENTS: usize = 4096;
const MAX_SECONDS: f64 = 60.0 * 60.0 * 24.0 * 30.0;

pub fn read(path: &Path) -> Option<Extracted> {
    let mut f = File::open(path).ok()?;
    let len = f.metadata().ok()?.len();
    let head: [u8; 12] = bytes(&mut f, 0)?;
    let secs = if head.starts_with(&[0x1A, 0x45, 0xDF, 0xA3]) {
        matroska(&mut f, len)
    } else if head.starts_with(b"RIFF") && &head[8..] == b"AVI " {
        avi(&mut f)
    } else {
        mp4(&mut f, len)
    }?;
    if !(secs.is_finite() && secs > 0.0 && secs < MAX_SECONDS) {
        return None;
    }
    let mut out = Extracted::default();
    out.meta.insert("duration".into(), clock(secs));
    Some(out)
}

fn clock(secs: f64) -> String {
    let s = secs.round() as u64;
    let (h, m, s) = (s / 3600, s / 60 % 60, s % 60);
    if h > 0 { format!("{h}:{m:02}:{s:02}") } else { format!("{m}:{s:02}") }
}
fn bytes<const N: usize>(f: &mut File, at: u64) -> Option<[u8; N]> {
    let mut b = [0; N];
    f.seek(SeekFrom::Start(at)).ok()?;
    f.read_exact(&mut b).ok()?;
    Some(b)
}
fn u32_at(f: &mut File, at: u64) -> Option<u64> {
    Some(u32::from_be_bytes(bytes(f, at)?).into())
}
fn u64_at(f: &mut File, at: u64) -> Option<u64> {
    Some(u64::from_be_bytes(bytes(f, at)?))
}

/// Procura uma caixa ISO BMFF entre `pos` e `end`; devolve os limites do conteúdo.
fn atom(f: &mut File, mut pos: u64, end: u64, name: &[u8; 4]) -> Option<(u64, u64)> {
    for _ in 0..MAX_ELEMENTS {
        if pos.checked_add(8)? > end {
            return None;
        }
        let kind: [u8; 4] = bytes(f, pos + 4)?;
        let (header, size) = match u32_at(f, pos)? {
            0 => (8, end - pos),
            1 => (16, u64_at(f, pos + 8)?),
            n => (8, n),
        };
        let next = pos.checked_add(size)?;
        if size < header || next > end {
            return None;
        }
        if kind == *name {
            return Some((pos + header, next));
        }
        pos = next;
    }
    None
}
fn mp4(f: &mut File, len: u64) -> Option<f64> {
    let (a, b) = atom(f, 0, len, b"moov")?;
    let (p, _) = atom(f, a, b, b"mvhd")?;
    let [version]: [u8; 1] = bytes(f, p)?;
    let (scale, duration) = if version == 1 { (u32_at(f, p + 20)?, u64_at(f, p + 24)?) } else { (u32_at(f, p + 12)?, u32_at(f, p + 16)?) };
    (scale > 0).then_some(duration as f64 / scale as f64)
}

/// Inteiro EBML de tamanho variável; devolve o valor e o comprimento. `None` no valor significa tamanho desconhecido.
fn vint(f: &mut File, at: u64, keep_marker: bool) -> Option<(Option<u64>, u64)> {
    let [first]: [u8; 1] = bytes(f, at)?;
    let n = u64::from(first.leading_zeros()) + 1;
    if n > 8 {
        return None;
    }
    let mut v = u64::from(first);
    if !keep_marker {
        v &= (1 << (8 - n)) - 1;
    }
    for i in 1..n {
        let [b]: [u8; 1] = bytes(f, at + i)?;
        v = v << 8 | u64::from(b);
    }
    let unknown = !keep_marker && v == (1u64 << (7 * n)) - 1;
    Some(((!unknown).then_some(v), n))
}
fn element(f: &mut File, mut pos: u64, end: u64, id: u64) -> Option<(u64, u64)> {
    for _ in 0..MAX_ELEMENTS {
        if pos >= end {
            return None;
        }
        let (kind, a) = vint(f, pos, true)?;
        let (size, b) = vint(f, pos + a, false)?;
        let start = pos + a + b;
        let stop = size.map_or(Some(end), |s| start.checked_add(s))?.min(end);
        if kind == Some(id) {
            return Some((start, stop));
        }
        pos = stop;
    }
    None
}
fn matroska(f: &mut File, len: u64) -> Option<f64> {
    let (a, b) = element(f, 0, len, 0x1853_8067)?;
    let (a, b) = element(f, a, b, 0x1549_A966)?;
    let scale = match element(f, a, b, 0x2A_D7B1) {
        Some((p, q)) if q - p <= 8 => (p..q).try_fold(0u64, |v, i| Some(v << 8 | u64::from(bytes::<1>(f, i)?[0])))?,
        _ => 1_000_000,
    };
    let (p, q) = element(f, a, b, 0x4489)?;
    let ticks = match q - p {
        4 => f64::from(f32::from_be_bytes(bytes(f, p)?)),
        8 => f64::from_be_bytes(bytes(f, p)?),
        _ => return None,
    };
    Some(ticks * scale as f64 / 1e9)
}
/// `avih` é sempre o primeiro bloco da lista `hdrl`.
fn avi(f: &mut File) -> Option<f64> {
    let h: [u8; 36] = bytes(f, 12)?;
    if &h[..4] != b"LIST" || &h[8..16] != b"hdrlavih" {
        return None;
    }
    let frame: [u8; 4] = h[20..24].try_into().ok()?;
    let total: [u8; 4] = bytes(f, 12 + 36)?;
    Some(f64::from(u32::from_le_bytes(frame)) * f64::from(u32::from_le_bytes(total)) / 1e6)
}
