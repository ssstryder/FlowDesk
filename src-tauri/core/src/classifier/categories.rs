//! Categorias integradas. Os identificadores são estáveis e independentes do idioma.
pub const UNKNOWN: &str = "unknown";

/// (id, pt, en, ícone, cor)
pub const BUILTIN: &[(&str, &str, &str, &str, &str)] = &[
    ("documents", "Documentos", "Documents", "file-text", "#6366F1"),
    ("documents.finance", "Finanças", "Finance", "landmark", "#22C55E"),
    ("documents.finance.invoices", "Faturas", "Invoices", "receipt-text", "#16A34A"),
    ("documents.finance.receipts", "Recibos", "Receipts", "receipt", "#4ADE80"),
    ("documents.work", "Trabalho", "Work", "briefcase", "#0EA5E9"),
    ("documents.cv", "Currículos", "Resumes", "id-card", "#0284C7"),
    ("documents.university", "Faculdade", "University", "graduation-cap", "#F59E0B"),
    ("documents.contracts", "Contratos", "Contracts", "file-signature", "#EAB308"),
    ("documents.presentations", "Apresentações", "Presentations", "presentation", "#F97316"),
    ("documents.spreadsheets", "Folhas de cálculo", "Spreadsheets", "sheet", "#10B981"),
    ("documents.ebooks", "E-books", "E-books", "book-open", "#A855F7"),
    ("images", "Imagens", "Images", "image", "#EC4899"),
    ("images.photos", "Fotografias", "Photos", "camera", "#F472B6"),
    ("images.screenshots", "Screenshots", "Screenshots", "monitor", "#DB2777"),
    ("videos", "Vídeos", "Videos", "film", "#EF4444"),
    ("audio", "Áudio", "Audio", "music", "#8B5CF6"),
    ("archives", "Arquivos", "Archives", "archive", "#A16207"),
    ("archives.backups", "Backups", "Backups", "database-backup", "#78716C"),
    ("installers", "Instaladores", "Installers", "package", "#64748B"),
    ("projects", "Projetos", "Projects", "folder-kanban", "#14B8A6"),
    ("projects.design", "Design", "Design", "palette", "#D946EF"),
    ("projects.code", "Programação", "Code", "code", "#38BDF8"),
    ("fonts", "Fontes", "Fonts", "type", "#94A3B8"),
    ("unknown", "Por organizar", "Unsorted", "circle-help", "#94A3B8"),
];

/// (categoria, MIME representativo, extensões)
const EXTENSIONS: &[(&str, &str, &str)] = &[
    ("documents", "application/pdf", "pdf"),
    ("documents", "application/msword", "doc docx odt rtf pages wpd tex"),
    ("documents", "text/plain", "txt md markdown log rst"),
    ("documents.spreadsheets", "application/vnd.ms-excel", "xls xlsx xlsm ods csv tsv numbers"),
    ("documents.presentations", "application/vnd.ms-powerpoint", "ppt pptx odp key pps ppsx"),
    ("documents.ebooks", "application/epub+zip", "epub mobi azw azw3 fb2 cbz cbr"),
    ("images", "image/*", "jpg jpeg png gif webp bmp tif tiff heic heif avif ico"),
    ("images.photos", "image/x-raw", "cr2 cr3 nef arw raf orf rw2 dng pef"),
    ("projects.design", "image/svg+xml", "svg psd ai eps indd xd fig sketch afdesign afphoto afpub xcf blend cdr dwg dxf stl step 3mf obj fbx"),
    ("videos", "video/*", "mp4 mov m4v avi mkv webm wmv flv mpg mpeg 3gp mts m2ts"),
    ("audio", "audio/*", "mp3 wav aac m4a flac ogg opus aiff aif wma mid midi caf"),
    ("archives", "application/zip", "zip rar 7z tar gz tgz bz2 xz zst tar.gz tar.bz2 tar.xz tar.zst lz4 cab"),
    ("archives.backups", "application/octet-stream", "bak backup old"),
    ("installers", "application/x-apple-diskimage", "dmg pkg mpkg msi exe deb rpm appimage apk ipa iso xip"),
    (
        "projects.code",
        "text/x-source",
        "js jsx ts tsx mjs cjs py ipynb rb php java kt kts swift c h cpp hpp cc cs go rs sh bash zsh sql html htm css scss vue svelte json yaml yml toml xml lua luau r m mm dart ex exs pl ps1 bat gradle",
    ),
    ("fonts", "font/*", "ttf otf woff woff2 ttc eot"),
];

pub fn by_extension(ext: &str) -> Option<(&'static str, &'static str)> {
    EXTENSIONS.iter().find(|(_, _, l)| l.split(' ').any(|e| e == ext)).map(|(c, m, _)| (*c, *m))
}
pub fn known_extensions() -> impl Iterator<Item = (&'static str, &'static str, &'static str)> {
    EXTENSIONS.iter().flat_map(|(c, m, l)| l.split(' ').map(move |e| (e, *c, *m)))
}
/// MIME concreto para apresentação e regras.
pub fn mime(ext: &str) -> Option<String> {
    let specific = match ext {
        "jpg" | "jpeg" => "image/jpeg",
        "tif" | "tiff" => "image/tiff",
        "heic" | "heif" => "image/heic",
        "ico" => "image/x-icon",
        "mov" => "video/quicktime",
        "mkv" => "video/x-matroska",
        "mp3" => "audio/mpeg",
        "docx" => "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "xlsx" => "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "pptx" => "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "csv" => "text/csv",
        "md" | "markdown" => "text/markdown",
        "rtf" => "application/rtf",
        "rar" => "application/vnd.rar",
        "7z" => "application/x-7z-compressed",
        "tar" => "application/x-tar",
        "gz" | "tgz" | "tar.gz" => "application/gzip",
        "svg" => "image/svg+xml",
        "psd" => "image/vnd.adobe.photoshop",
        "json" => "application/json",
        "html" | "htm" => "text/html",
        _ => "",
    };
    if !specific.is_empty() {
        return Some(specific.into());
    }
    by_extension(ext).map(|(_, m)| m.replace('*', ext))
}
