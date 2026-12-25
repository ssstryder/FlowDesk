//! Modo de desenvolvimento: base de dados própria e uma pasta sintética dentro dos dados da aplicação.
use crate::domain::*;
use crate::engine::Engine;
use crate::errors::{Result, err};

const SAMPLES: &[(&str, &[u8])] = &[
    ("fatura-eletricidade-março.pdf", b"%PDF-1.4 demo"),
    ("Recibo ginásio.txt", b"Recibo de demonstracao"),
    ("Screenshot 2026-01-10 at 10.00.00.png", b"\x89PNG\r\n\x1a\ndemo"),
    ("IMG_2041.jpg", b"\xff\xd8\xff\xe0demo"),
    ("relatorio trimestral.docx", b"demo"),
    ("notas soltas.txt", b"unidade curricular docente bibliografia"),
    ("musica.mp3", b"ID3demo"),
    ("video ferias.mp4", b"demo"),
    ("backup-site.zip", b"PK\x03\x04demo"),
    ("Instalador.dmg", b"demo"),
    ("dados.xyz123", b"formato desconhecido"),
    ("transferencia.pdf.crdownload", b"parcial"),
];

impl Engine {
    fn dev_only(&self) -> Result<()> {
        if self.dev_mode { Ok(()) } else { err("unsupported", "só disponível em modo de desenvolvimento") }
    }
    /// Cria uma pasta nova com ficheiros sintéticos e adiciona-a como localização.
    pub fn dev_sandbox(&self) -> Result<Location> {
        self.dev_only()?;
        let n = std::fs::read_dir(self.data_dir.join("sandbox")).map_or(0, |d| d.count());
        let dir = self.data_dir.join("sandbox").join(format!("Demo {}", n + 1));
        std::fs::create_dir_all(dir.join("projeto-demo/src"))?;
        std::fs::write(dir.join("projeto-demo/package.json"), "{}")?;
        std::fs::write(dir.join("projeto-demo/src/index.js"), "")?;
        // Datas antigas para que os ficheiros sejam considerados estáveis de imediato.
        let old = std::time::SystemTime::now() - std::time::Duration::from_secs(86_400 * 40);
        for (name, data) in SAMPLES {
            let f = std::fs::OpenOptions::new().write(true).create_new(true).open(dir.join(name))?;
            std::io::Write::write_all(&mut &f, data)?;
            f.set_modified(old)?;
        }
        std::fs::create_dir_all(dir.join("Documentos"))?;
        self.add_location(&dir, "custom")
    }
    pub fn faults(&self) -> Faults {
        self.faults.read().clone()
    }
    pub fn set_faults(&self, f: Faults) -> Result<()> {
        self.dev_only()?;
        *self.faults.write() = f;
        Ok(())
    }
}
