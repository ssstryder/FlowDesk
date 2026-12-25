// Gerado por `npm run contract`; não editar.
import type * as T from "../src/types/ipc";
const check = <X>(_: X) => {};
check<T.Settings>({
  "general": {
    "language": "auto",
    "closeBehavior": "background",
    "onboardingDone": false,
    "searchHistory": false
  },
  "appearance": {
    "theme": "system",
    "accent": "#8B5CF6",
    "glass": 62,
    "blur": 24,
    "transparency": true,
    "animations": true,
    "reducedMotion": false,
    "highContrast": false,
    "density": "comfortable",
    "sidebar": "expanded"
  },
  "organization": {
    "maxDepth": 3,
    "minFilesForSubfolder": 1,
    "dateGrouping": "none",
    "confidenceThreshold": 0.6,
    "unknownBehavior": "move",
    "contentAnalysis": true
  },
  "ai": {
    "enabled": false,
    "model": "gemini-3.5-flash-lite",
    "privacyLevel": 1,
    "fullContentAcknowledged": false,
    "dailyLimit": 200,
    "monthlyLimit": 3000,
    "perMinuteLimit": 8,
    "timeoutSecs": 30,
    "maxFilesPerRequest": 15,
    "maxExcerptBytes": 1500,
    "confidenceThreshold": 0.7,
    "excludedExtensions": [],
    "excludedCategories": [
      "documents.contracts"
    ]
  },
  "performance": {
    "maxConcurrentTasks": 2,
    "onBattery": "reduce",
    "maxHashSizeMb": 20480
  },
  "notifications": {
    "native": true,
    "quietEnabled": false,
    "quietStart": "22:00",
    "quietEnd": "08:00",
    "disabledKinds": [],
    "maxNativePerHour": 12
  },
  "data": {
    "backupFrequency": "daily",
    "backupRetention": 7,
    "reportIncludePaths": false,
    "logLevel": "info",
    "logRetentionDays": 14
  }
});
check<T.RuleTestResult>({
  "matched": 0,
  "total": 0,
  "sample": []
});
check<T.Rule[]>([
  {
    "id": "1c2445db-1317-4382-a7b8-fe5db641346e",
    "name": "r",
    "description": "",
    "enabled": true,
    "priority": 1,
    "locationIds": [
      "6e749483-457e-4ccd-aef8-5f1b5122cc62"
    ],
    "match": "all",
    "conditions": [
      {
        "type": "group",
        "match": "any",
        "conditions": [
          {
            "type": "condition",
            "field": "name",
            "op": "contains",
            "value": "notas"
          }
        ]
      }
    ],
    "actions": [
      {
        "type": "moveToFolder",
        "destinationId": "5831c689-ce6b-4ea6-a89f-6a6e9ffe05d5",
        "subfolder": "a"
      },
      {
        "type": "groupByDate",
        "by": "year"
      }
    ],
    "createdAt": "2026-12-25T11:20:12.479Z",
    "lastRunAt": null,
    "affectedCount": 0
  }
]);
check<T.RuleConflict[]>([]);
check<T.AuthorizedDestination[]>([
  {
    "id": "5831c689-ce6b-4ea6-a89f-6a6e9ffe05d5",
    "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/saida",
    "label": "saida",
    "kind": "custom",
    "exists": true
  }
]);
check<T.ProtectionProfile[]>([
  {
    "id": "default",
    "name": "Padrão",
    "builtin": true,
    "entries": [],
    "protectedCategories": [],
    "aiExcluded": false
  },
  {
    "id": "developer",
    "name": "Programador",
    "builtin": true,
    "entries": [
      {
        "kind": "folder",
        "value": "node_modules"
      },
      {
        "kind": "folder",
        "value": ".venv"
      },
      {
        "kind": "folder",
        "value": "venv"
      },
      {
        "kind": "folder",
        "value": "target"
      },
      {
        "kind": "folder",
        "value": ".cargo"
      },
      {
        "kind": "folder",
        "value": ".idea"
      },
      {
        "kind": "folder",
        "value": ".vscode"
      },
      {
        "kind": "folder",
        "value": ".next"
      },
      {
        "kind": "folder",
        "value": ".git"
      },
      {
        "kind": "folder",
        "value": ".github"
      },
      {
        "kind": "folder",
        "value": "build"
      },
      {
        "kind": "folder",
        "value": "dist"
      },
      {
        "kind": "folder",
        "value": "__pycache__"
      },
      {
        "kind": "folder",
        "value": "deriveddata"
      },
      {
        "kind": "folder",
        "value": ".gradle"
      },
      {
        "kind": "extension",
        "value": "env"
      },
      {
        "kind": "extension",
        "value": "pem"
      },
      {
        "kind": "extension",
        "value": "key"
      },
      {
        "kind": "extension",
        "value": "p12"
      },
      {
        "kind": "extension",
        "value": "mobileprovision"
      },
      {
        "kind": "extension",
        "value": "lock"
      },
      {
        "kind": "pattern",
        "value": "Dockerfile*"
      },
      {
        "kind": "pattern",
        "value": "Makefile"
      },
      {
        "kind": "pattern",
        "value": "docker-compose*"
      }
    ],
    "protectedCategories": [
      "projects.code"
    ],
    "aiExcluded": false
  },
  {
    "id": "student",
    "name": "Estudante",
    "builtin": true,
    "entries": [
      {
        "kind": "pattern",
        "value": "*em curso*"
      },
      {
        "kind": "pattern",
        "value": "*wip*"
      },
      {
        "kind": "pattern",
        "value": "*rascunho*"
      },
      {
        "kind": "pattern",
        "value": "*draft*"
      },
      {
        "kind": "folder",
        "value": "Faculdade"
      },
      {
        "kind": "folder",
        "value": "Universidade"
      },
      {
        "kind": "folder",
        "value": "University"
      },
      {
        "kind": "folder",
        "value": "School"
      },
      {
        "kind": "folder",
        "value": "Escola"
      },
      {
        "kind": "folder",
        "value": "Tese"
      },
      {
        "kind": "folder",
        "value": "Thesis"
      }
    ],
    "protectedCategories": [],
    "aiExcluded": false
  },
  {
    "id": "photographer",
    "name": "Fotógrafo",
    "builtin": true,
    "entries": [
      {
        "kind": "extension",
        "value": "cr2"
      },
      {
        "kind": "extension",
        "value": "cr3"
      },
      {
        "kind": "extension",
        "value": "crw"
      },
      {
        "kind": "extension",
        "value": "nef"
      },
      {
        "kind": "extension",
        "value": "nrw"
      },
      {
        "kind": "extension",
        "value": "arw"
      },
      {
        "kind": "extension",
        "value": "srf"
      },
      {
        "kind": "extension",
        "value": "sr2"
      },
      {
        "kind": "extension",
        "value": "raf"
      },
      {
        "kind": "extension",
        "value": "orf"
      },
      {
        "kind": "extension",
        "value": "rw2"
      },
      {
        "kind": "extension",
        "value": "dng"
      },
      {
        "kind": "extension",
        "value": "pef"
      },
      {
        "kind": "extension",
        "value": "raw"
      },
      {
        "kind": "extension",
        "value": "3fr"
      },
      {
        "kind": "extension",
        "value": "iiq"
      },
      {
        "kind": "extension",
        "value": "xmp"
      },
      {
        "kind": "extension",
        "value": "aae"
      },
      {
        "kind": "extension",
        "value": "lrcat"
      },
      {
        "kind": "extension",
        "value": "lrcat-data"
      },
      {
        "kind": "extension",
        "value": "lrprev"
      },
      {
        "kind": "extension",
        "value": "cosessiondb"
      },
      {
        "kind": "extension",
        "value": "thm"
      },
      {
        "kind": "extension",
        "value": "dop"
      },
      {
        "kind": "extension",
        "value": "pp3"
      },
      {
        "kind": "folder",
        "value": "Lightroom"
      },
      {
        "kind": "folder",
        "value": "Capture One"
      },
      {
        "kind": "folder",
        "value": "Captures"
      },
      {
        "kind": "folder",
        "value": "RAW"
      }
    ],
    "protectedCategories": [],
    "aiExcluded": false
  },
  {
    "id": "professional",
    "name": "Profissional",
    "builtin": true,
    "entries": [
      {
        "kind": "pattern",
        "value": "*confidencial*"
      },
      {
        "kind": "pattern",
        "value": "*confidential*"
      },
      {
        "kind": "regex",
        "value": "(?i)\\bnda\\b"
      },
      {
        "kind": "folder",
        "value": "Clientes"
      },
      {
        "kind": "folder",
        "value": "Clients"
      },
      {
        "kind": "folder",
        "value": "Projetos"
      },
      {
        "kind": "folder",
        "value": "Projects"
      },
      {
        "kind": "folder",
        "value": "Contabilidade"
      },
      {
        "kind": "folder",
        "value": "Accounting"
      },
      {
        "kind": "extension",
        "value": "pfx"
      },
      {
        "kind": "extension",
        "value": "p12"
      },
      {
        "kind": "extension",
        "value": "pem"
      }
    ],
    "protectedCategories": [
      "documents.contracts"
    ],
    "aiExcluded": true
  }
]);
check<T.StandardLocation[]>([
  {
    "kind": "desktop",
    "path": "",
    "exists": true,
    "added": false
  },
  {
    "kind": "downloads",
    "path": "",
    "exists": true,
    "added": false
  },
  {
    "kind": "documents",
    "path": "",
    "exists": true,
    "added": false
  },
  {
    "kind": "pictures",
    "path": "",
    "exists": true,
    "added": false
  },
  {
    "kind": "movies",
    "path": "",
    "exists": true,
    "added": false
  }
]);
check<T.Plan>({
  "id": "fc26bed4-c5e7-46d7-b64f-f7c1980eb05b",
  "locationId": "6e749483-457e-4ccd-aef8-5f1b5122cc62",
  "createdAt": "2026-12-25T11:20:12.515Z",
  "items": [
    {
      "id": 1,
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/projeto-demo",
      "name": "projeto-demo",
      "size": 128,
      "status": "protected",
      "destPath": null,
      "categoryId": null,
      "confidence": null,
      "source": null,
      "reason": {
        "code": "project",
        "params": {
          "marker": "package.json"
        }
      },
      "ruleId": null,
      "renamed": false,
      "lowConfidence": false,
      "unknown": false
    },
    {
      "id": 2,
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/transferencia.pdf.crdownload",
      "name": "transferencia.pdf.crdownload",
      "size": 7,
      "status": "protected",
      "destPath": null,
      "categoryId": null,
      "confidence": null,
      "source": null,
      "reason": {
        "code": "incomplete_download",
        "params": {}
      },
      "ruleId": null,
      "renamed": false,
      "lowConfidence": false,
      "unknown": false
    },
    {
      "id": 3,
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/IMG_2041.jpg",
      "name": "IMG_2041.jpg",
      "size": 8,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Images/Photos/IMG_2041.jpg",
      "categoryId": "images.photos",
      "confidence": 0.84,
      "source": "name",
      "reason": {
        "code": "name_pattern",
        "params": {
          "pattern": "fotografia"
        }
      },
      "ruleId": null,
      "renamed": false,
      "lowConfidence": false,
      "unknown": false
    },
    {
      "id": 4,
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Instalador.dmg",
      "name": "Instalador.dmg",
      "size": 4,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Installers/Instalador.dmg",
      "categoryId": "installers",
      "confidence": 0.92,
      "source": "extension",
      "reason": {
        "code": "extension",
        "params": {
          "ext": "dmg"
        }
      },
      "ruleId": null,
      "renamed": false,
      "lowConfidence": false,
      "unknown": false
    },
    {
      "id": 5,
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Recibo ginásio.txt",
      "name": "Recibo ginásio.txt",
      "size": 22,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Documentos/Finance/Receipts/Recibo ginásio.txt",
      "categoryId": "documents.finance.receipts",
      "confidence": 0.92,
      "source": "name",
      "reason": {
        "code": "name_pattern",
        "params": {
          "pattern": "recibo"
        }
      },
      "ruleId": null,
      "renamed": false,
      "lowConfidence": false,
      "unknown": false
    },
    {
      "id": 6,
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Screenshot 2026-01-10 at 10.00.00.png",
      "name": "Screenshot 2026-01-10 at 10.00.00.png",
      "size": 12,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Images/Screenshots/Screenshot 2026-01-10 at 10.00.00.png",
      "categoryId": "images.screenshots",
      "confidence": 0.97,
      "source": "name",
      "reason": {
        "code": "name_pattern",
        "params": {
          "pattern": "screenshot"
        }
      },
      "ruleId": null,
      "renamed": false,
      "lowConfidence": false,
      "unknown": false
    },
    {
      "id": 7,
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/backup-site.zip",
      "name": "backup-site.zip",
      "size": 8,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Archives/Backups/backup-site.zip",
      "categoryId": "archives.backups",
      "confidence": 0.88,
      "source": "name",
      "reason": {
        "code": "name_pattern",
        "params": {
          "pattern": "backup"
        }
      },
      "ruleId": null,
      "renamed": false,
      "lowConfidence": false,
      "unknown": false
    },
    {
      "id": 8,
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/copia.jpg",
      "name": "copia.jpg",
      "size": 8,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Images/copia.jpg",
      "categoryId": "images",
      "confidence": 0.7,
      "source": "extension",
      "reason": {
        "code": "extension",
        "params": {
          "ext": "jpg"
        }
      },
      "ruleId": null,
      "renamed": false,
      "lowConfidence": false,
      "unknown": false
    },
    {
      "id": 9,
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/dados.xyz123",
      "name": "dados.xyz123",
      "size": 20,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Unsorted/dados.xyz123",
      "categoryId": "unknown",
      "confidence": 0.0,
      "source": "fallback",
      "reason": {
        "code": "unknown_type",
        "params": {}
      },
      "ruleId": null,
      "renamed": false,
      "lowConfidence": false,
      "unknown": true
    },
    {
      "id": 10,
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/fatura-eletricidade-março.pdf",
      "name": "fatura-eletricidade-março.pdf",
      "size": 13,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Documentos/Finance/Invoices/fatura-eletricidade-março.pdf",
      "categoryId": "documents.finance.invoices",
      "confidence": 0.93,
      "source": "name",
      "reason": {
        "code": "name_pattern",
        "params": {
          "pattern": "fatura"
        }
      },
      "ruleId": null,
      "renamed": false,
      "lowConfidence": false,
      "unknown": false
    },
    {
      "id": 11,
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/musica.mp3",
      "name": "musica.mp3",
      "size": 7,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Audio/musica.mp3",
      "categoryId": "audio",
      "confidence": 0.92,
      "source": "extension",
      "reason": {
        "code": "extension",
        "params": {
          "ext": "mp3"
        }
      },
      "ruleId": null,
      "renamed": false,
      "lowConfidence": false,
      "unknown": false
    },
    {
      "id": 12,
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/notas soltas.txt",
      "name": "notas soltas.txt",
      "size": 39,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/saida/a/2026/notas soltas.txt",
      "categoryId": "documents.university",
      "confidence": 0.9,
      "source": "rule",
      "reason": {
        "code": "rule_match",
        "params": {
          "rule": "r"
        }
      },
      "ruleId": "1c2445db-1317-4382-a7b8-fe5db641346e",
      "renamed": false,
      "lowConfidence": false,
      "unknown": false
    },
    {
      "id": 13,
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/relatorio trimestral.docx",
      "name": "relatorio trimestral.docx",
      "size": 4,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Documentos/Work/relatorio trimestral.docx",
      "categoryId": "documents.work",
      "confidence": 0.78,
      "source": "name",
      "reason": {
        "code": "name_pattern",
        "params": {
          "pattern": "relatório"
        }
      },
      "ruleId": null,
      "renamed": false,
      "lowConfidence": false,
      "unknown": false
    },
    {
      "id": 14,
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/video ferias.mp4",
      "name": "video ferias.mp4",
      "size": 4,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Videos/video ferias.mp4",
      "categoryId": "videos",
      "confidence": 0.92,
      "source": "extension",
      "reason": {
        "code": "extension",
        "params": {
          "ext": "mp4"
        }
      },
      "ruleId": null,
      "renamed": false,
      "lowConfidence": false,
      "unknown": false
    }
  ],
  "foldersToCreate": [
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Archives",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Archives/Backups",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Audio",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Documentos/Finance",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Documentos/Finance/Invoices",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Documentos/Finance/Receipts",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Documentos/Work",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Images",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Images/Photos",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Images/Screenshots",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Installers",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Unsorted",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Videos",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/saida/a",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/saida/a/2026"
  ],
  "summary": {
    "total": 14,
    "toMove": 12,
    "protected": 2,
    "skipped": 0,
    "organized": 0,
    "unknown": 1,
    "lowConfidence": 0,
    "conflicts": 0,
    "bytes": 149
  },
  "aiRequests": 0,
  "aiCandidates": 1,
  "estimatedMs": null
});
check<T.Task>({
  "id": "1eba1dd5-3a39-428f-be66-f175f6b8c783",
  "kind": "simulate",
  "state": "completed",
  "locationId": "6e749483-457e-4ccd-aef8-5f1b5122cc62",
  "stage": "done",
  "processed": 11,
  "total": 12,
  "startedAt": "2026-12-25T11:20:12.489Z",
  "finishedAt": "2026-12-25T11:20:12.515Z",
  "elapsedMs": 25,
  "etaMs": null,
  "errorCount": 0,
  "error": null,
  "canPause": true,
  "canCancel": true,
  "resultId": "fc26bed4-c5e7-46d7-b64f-f7c1980eb05b"
});
check<T.DuplicateSummary>({
  "groups": 2,
  "files": 5,
  "reclaimable": 16,
  "lastRunAt": "2026-12-25T11:20:12.523Z",
  "skippedLarge": 0
});
check<T.Page<T.DuplicateGroup>>({
  "items": [
    {
      "id": "4d8fe1bd-ddb4-4ce9-a39c-060cc52473dc",
      "size": 8,
      "hash": "cc3ea5208643343e51c6177224823d8607d2f7debf4774b36e55f342b988d0d9",
      "reclaimable": 8,
      "entries": [
        {
          "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/IMG_2041.jpg",
          "name": "IMG_2041.jpg",
          "locationId": "6e749483-457e-4ccd-aef8-5f1b5122cc62",
          "createdAt": "2026-11-15T11:20:12.468Z",
          "modifiedAt": "2026-11-15T11:20:12.468Z",
          "hardLink": false
        },
        {
          "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/copia.jpg",
          "name": "copia.jpg",
          "locationId": "6e749483-457e-4ccd-aef8-5f1b5122cc62",
          "createdAt": "2026-11-15T11:20:12.468Z",
          "modifiedAt": "2026-11-15T11:20:12.468Z",
          "hardLink": false
        }
      ]
    },
    {
      "id": "75bbaa32-641c-45e5-b3dc-ea226ce955a6",
      "size": 4,
      "hash": "811717648744df4f18656c5f4a833b7b09a90be78205a0e0eeff8b9dbb0202fe",
      "reclaimable": 8,
      "entries": [
        {
          "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Instalador.dmg",
          "name": "Instalador.dmg",
          "locationId": "6e749483-457e-4ccd-aef8-5f1b5122cc62",
          "createdAt": "2026-11-15T11:20:12.468Z",
          "modifiedAt": "2026-11-15T11:20:12.468Z",
          "hardLink": false
        },
        {
          "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/relatorio trimestral.docx",
          "name": "relatorio trimestral.docx",
          "locationId": "6e749483-457e-4ccd-aef8-5f1b5122cc62",
          "createdAt": "2026-11-15T11:20:12.468Z",
          "modifiedAt": "2026-11-15T11:20:12.468Z",
          "hardLink": false
        },
        {
          "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/video ferias.mp4",
          "name": "video ferias.mp4",
          "locationId": "6e749483-457e-4ccd-aef8-5f1b5122cc62",
          "createdAt": "2026-11-15T11:20:12.468Z",
          "modifiedAt": "2026-11-15T11:20:12.468Z",
          "hardLink": false
        }
      ]
    }
  ],
  "total": 2
});
check<T.Page<T.FileEntry>>({
  "items": [
    {
      "id": 6,
      "locationId": "6e749483-457e-4ccd-aef8-5f1b5122cc62",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/notas soltas.txt",
      "name": "notas soltas.txt",
      "extension": "txt",
      "kind": "file",
      "size": 39,
      "allocated": 4096,
      "createdAt": "2026-11-15T11:20:12.468Z",
      "modifiedAt": "2026-11-15T11:20:12.468Z",
      "accessedAt": "2026-12-25T11:20:12.469Z",
      "categoryId": "documents",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 4,
      "locationId": "6e749483-457e-4ccd-aef8-5f1b5122cc62",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Recibo ginásio.txt",
      "name": "Recibo ginásio.txt",
      "extension": "txt",
      "kind": "file",
      "size": 22,
      "allocated": 4096,
      "createdAt": "2026-11-15T11:20:12.468Z",
      "modifiedAt": "2026-11-15T11:20:12.468Z",
      "accessedAt": "2026-12-25T11:20:12.468Z",
      "categoryId": "documents.finance.receipts",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 10,
      "locationId": "6e749483-457e-4ccd-aef8-5f1b5122cc62",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/dados.xyz123",
      "name": "dados.xyz123",
      "extension": "xyz123",
      "kind": "file",
      "size": 20,
      "allocated": 4096,
      "createdAt": "2026-11-15T11:20:12.468Z",
      "modifiedAt": "2026-11-15T11:20:12.468Z",
      "accessedAt": "2026-12-25T11:20:12.469Z",
      "categoryId": "unknown",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 5,
      "locationId": "6e749483-457e-4ccd-aef8-5f1b5122cc62",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/fatura-eletricidade-março.pdf",
      "name": "fatura-eletricidade-março.pdf",
      "extension": "pdf",
      "kind": "file",
      "size": 13,
      "allocated": 4096,
      "createdAt": "2026-11-15T11:20:12.468Z",
      "modifiedAt": "2026-11-15T11:20:12.468Z",
      "accessedAt": "2026-12-25T11:20:12.468Z",
      "categoryId": "documents.finance.invoices",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 9,
      "locationId": "6e749483-457e-4ccd-aef8-5f1b5122cc62",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Screenshot 2026-01-10 at 10.00.00.png",
      "name": "Screenshot 2026-01-10 at 10.00.00.png",
      "extension": "png",
      "kind": "file",
      "size": 12,
      "allocated": 4096,
      "createdAt": "2026-11-15T11:20:12.468Z",
      "modifiedAt": "2026-11-15T11:20:12.468Z",
      "accessedAt": "2026-12-25T11:20:12.468Z",
      "categoryId": "images.screenshots",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 1,
      "locationId": "6e749483-457e-4ccd-aef8-5f1b5122cc62",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/backup-site.zip",
      "name": "backup-site.zip",
      "extension": "zip",
      "kind": "file",
      "size": 8,
      "allocated": 4096,
      "createdAt": "2026-11-15T11:20:12.468Z",
      "modifiedAt": "2026-11-15T11:20:12.468Z",
      "accessedAt": "2026-12-25T11:20:12.469Z",
      "categoryId": "archives.backups",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 11,
      "locationId": "6e749483-457e-4ccd-aef8-5f1b5122cc62",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/IMG_2041.jpg",
      "name": "IMG_2041.jpg",
      "extension": "jpg",
      "kind": "file",
      "size": 8,
      "allocated": 4096,
      "createdAt": "2026-11-15T11:20:12.468Z",
      "modifiedAt": "2026-11-15T11:20:12.468Z",
      "accessedAt": "2026-12-25T11:20:12.468Z",
      "categoryId": "images.photos",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 12,
      "locationId": "6e749483-457e-4ccd-aef8-5f1b5122cc62",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/copia.jpg",
      "name": "copia.jpg",
      "extension": "jpg",
      "kind": "file",
      "size": 8,
      "allocated": 4096,
      "createdAt": "2026-11-15T11:20:12.468Z",
      "modifiedAt": "2026-11-15T11:20:12.468Z",
      "accessedAt": "2026-12-25T11:20:12.468Z",
      "categoryId": "images",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 3,
      "locationId": "6e749483-457e-4ccd-aef8-5f1b5122cc62",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/transferencia.pdf.crdownload",
      "name": "transferencia.pdf.crdownload",
      "extension": "crdownload",
      "kind": "file",
      "size": 7,
      "allocated": 4096,
      "createdAt": "2026-11-15T11:20:12.468Z",
      "modifiedAt": "2026-11-15T11:20:12.468Z",
      "accessedAt": "2026-12-25T11:20:12.469Z",
      "categoryId": "unknown",
      "protected": true,
      "protectedReason": "incomplete_download"
    },
    {
      "id": 14,
      "locationId": "6e749483-457e-4ccd-aef8-5f1b5122cc62",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/musica.mp3",
      "name": "musica.mp3",
      "extension": "mp3",
      "kind": "file",
      "size": 7,
      "allocated": 4096,
      "createdAt": "2026-11-15T11:20:12.468Z",
      "modifiedAt": "2026-11-15T11:20:12.468Z",
      "accessedAt": "2026-12-25T11:20:12.469Z",
      "categoryId": "audio",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 2,
      "locationId": "6e749483-457e-4ccd-aef8-5f1b5122cc62",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/video ferias.mp4",
      "name": "video ferias.mp4",
      "extension": "mp4",
      "kind": "file",
      "size": 4,
      "allocated": 4096,
      "createdAt": "2026-11-15T11:20:12.468Z",
      "modifiedAt": "2026-11-15T11:20:12.468Z",
      "accessedAt": "2026-12-25T11:20:12.469Z",
      "categoryId": "videos",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 7,
      "locationId": "6e749483-457e-4ccd-aef8-5f1b5122cc62",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Instalador.dmg",
      "name": "Instalador.dmg",
      "extension": "dmg",
      "kind": "file",
      "size": 4,
      "allocated": 4096,
      "createdAt": "2026-11-15T11:20:12.468Z",
      "modifiedAt": "2026-11-15T11:20:12.468Z",
      "accessedAt": "2026-12-25T11:20:12.469Z",
      "categoryId": "installers",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 13,
      "locationId": "6e749483-457e-4ccd-aef8-5f1b5122cc62",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/relatorio trimestral.docx",
      "name": "relatorio trimestral.docx",
      "extension": "docx",
      "kind": "file",
      "size": 4,
      "allocated": 4096,
      "createdAt": "2026-11-15T11:20:12.468Z",
      "modifiedAt": "2026-11-15T11:20:12.468Z",
      "accessedAt": "2026-12-25T11:20:12.469Z",
      "categoryId": "documents.work",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 8,
      "locationId": "6e749483-457e-4ccd-aef8-5f1b5122cc62",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/projeto-demo",
      "name": "projeto-demo",
      "extension": "",
      "kind": "project",
      "size": 2,
      "allocated": 4096,
      "createdAt": "2026-12-25T11:20:12.468Z",
      "modifiedAt": "2026-12-25T11:20:12.468Z",
      "accessedAt": "2026-12-25T11:20:12.519Z",
      "categoryId": "projects.code",
      "protected": true,
      "protectedReason": "project"
    }
  ],
  "total": 14
});
check<T.Preview>({
  "kind": "text",
  "name": "notas soltas.txt",
  "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/notas soltas.txt",
  "size": 39,
  "mime": "text/plain",
  "createdAt": "2026-11-15T11:20:12.468Z",
  "modifiedAt": "2026-11-15T11:20:12.468Z",
  "text": "unidade curricular docente bibliografia",
  "truncated": false,
  "dataUrl": null,
  "metadata": {}
});
check<T.Preview>({
  "kind": "none",
  "name": "backup-site.zip",
  "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/backup-site.zip",
  "size": 8,
  "mime": "application/zip",
  "createdAt": "2026-11-15T11:20:12.468Z",
  "modifiedAt": "2026-11-15T11:20:12.468Z",
  "text": null,
  "truncated": false,
  "dataUrl": null,
  "metadata": {}
});
check<T.Preview>({
  "kind": "none",
  "name": "dados.xyz123",
  "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/dados.xyz123",
  "size": 20,
  "mime": null,
  "createdAt": "2026-11-15T11:20:12.468Z",
  "modifiedAt": "2026-11-15T11:20:12.468Z",
  "text": null,
  "truncated": false,
  "dataUrl": null,
  "metadata": {}
});
check<T.DevFaults>({
  "ai": "none",
  "permissionDenied": false,
  "interruptBeforeMove": false,
  "interruptAfterMove": true
});
check<T.Location[]>([
  {
    "id": "6e749483-457e-4ccd-aef8-5f1b5122cc62",
    "name": "Demo 1",
    "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1",
    "icon": "folder",
    "kind": "custom",
    "enabled": true,
    "favorite": false,
    "status": "ok",
    "statusDetail": null,
    "fileCount": 14,
    "totalSize": 158,
    "lastScanAt": "2026-12-25T11:20:12.520Z",
    "lastOrganizedAt": "2026-12-25T11:20:28.631Z",
    "nextRunAt": null,
    "overlaps": [],
    "settings": {
      "destinationMode": "internal",
      "centralDestinationId": null,
      "customDestinations": [],
      "scanDepth": 1,
      "profileId": "default",
      "dateGrouping": null,
      "aiAllowed": true,
      "notifications": true,
      "exclusions": [],
      "watch": {
        "mode": "off",
        "intervalMinutes": 60,
        "times": [
          "18:00"
        ],
        "weekdays": [
          0,
          1,
          2,
          3,
          4,
          5,
          6
        ],
        "stabilitySecs": 10,
        "maxFilesPerRun": 500,
        "pauseOnBattery": false
      }
    }
  }
]);
check<T.Page<T.Session>>({
  "items": [
    {
      "id": "e6cefff0-b5bf-488a-867d-7d6b71889ea8",
      "kind": "manual",
      "locationId": "6e749483-457e-4ccd-aef8-5f1b5122cc62",
      "locationName": "Demo 1",
      "startedAt": "2026-12-25T11:20:28.611Z",
      "finishedAt": "2026-12-25T11:20:28.631Z",
      "state": "completed",
      "analyzed": 14,
      "moved": 12,
      "skipped": 2,
      "errors": 0,
      "durationMs": 19,
      "rulesVersion": "b30a4b702e15",
      "undoable": 12
    }
  ],
  "total": 1
});
check<T.Page<T.Operation>>({
  "items": [
    {
      "id": "6cf75805-7a2c-46ef-9c60-5b348b369b8d",
      "sessionId": "e6cefff0-b5bf-488a-867d-7d6b71889ea8",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/IMG_2041.jpg",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Images/Photos/IMG_2041.jpg",
      "originalName": "IMG_2041.jpg",
      "finalName": "IMG_2041.jpg",
      "size": 8,
      "hash": null,
      "categoryId": "images.photos",
      "confidence": 0.84,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T11:20:28.611Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "757e2414-3d68-4556-afd4-f68f14bf69fd",
      "sessionId": "e6cefff0-b5bf-488a-867d-7d6b71889ea8",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Instalador.dmg",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Installers/Instalador.dmg",
      "originalName": "Instalador.dmg",
      "finalName": "Instalador.dmg",
      "size": 4,
      "hash": null,
      "categoryId": "installers",
      "confidence": 0.92,
      "source": "extension",
      "ruleId": null,
      "createdAt": "2026-12-25T11:20:28.611Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "2a5f8537-6f39-4c3c-ba4b-78b8b5bfc045",
      "sessionId": "e6cefff0-b5bf-488a-867d-7d6b71889ea8",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Recibo ginásio.txt",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Documentos/Finance/Receipts/Recibo ginásio.txt",
      "originalName": "Recibo ginásio.txt",
      "finalName": "Recibo ginásio.txt",
      "size": 22,
      "hash": null,
      "categoryId": "documents.finance.receipts",
      "confidence": 0.92,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T11:20:28.611Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "c4bb94f8-2905-43b6-bf94-9d31fb74f14b",
      "sessionId": "e6cefff0-b5bf-488a-867d-7d6b71889ea8",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Screenshot 2026-01-10 at 10.00.00.png",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Images/Screenshots/Screenshot 2026-01-10 at 10.00.00.png",
      "originalName": "Screenshot 2026-01-10 at 10.00.00.png",
      "finalName": "Screenshot 2026-01-10 at 10.00.00.png",
      "size": 12,
      "hash": null,
      "categoryId": "images.screenshots",
      "confidence": 0.97,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T11:20:28.611Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "ffa2452a-836e-4aa3-aabd-d477833ed53b",
      "sessionId": "e6cefff0-b5bf-488a-867d-7d6b71889ea8",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/backup-site.zip",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Archives/Backups/backup-site.zip",
      "originalName": "backup-site.zip",
      "finalName": "backup-site.zip",
      "size": 8,
      "hash": null,
      "categoryId": "archives.backups",
      "confidence": 0.88,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T11:20:28.611Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "8300f3cf-27a1-4d53-bb5c-f341f1b43174",
      "sessionId": "e6cefff0-b5bf-488a-867d-7d6b71889ea8",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/copia.jpg",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Images/copia.jpg",
      "originalName": "copia.jpg",
      "finalName": "copia.jpg",
      "size": 8,
      "hash": null,
      "categoryId": "images",
      "confidence": 0.7,
      "source": "extension",
      "ruleId": null,
      "createdAt": "2026-12-25T11:20:28.611Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "074d276c-0b7f-493d-aa94-6bf834937d65",
      "sessionId": "e6cefff0-b5bf-488a-867d-7d6b71889ea8",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/dados.xyz123",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Unsorted/dados.xyz123",
      "originalName": "dados.xyz123",
      "finalName": "dados.xyz123",
      "size": 20,
      "hash": null,
      "categoryId": "unknown",
      "confidence": 0.0,
      "source": "fallback",
      "ruleId": null,
      "createdAt": "2026-12-25T11:20:28.611Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "b034b8ad-d8a1-4dcd-8752-e153ba6bcee1",
      "sessionId": "e6cefff0-b5bf-488a-867d-7d6b71889ea8",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/fatura-eletricidade-março.pdf",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Documentos/Finance/Invoices/fatura-eletricidade-março.pdf",
      "originalName": "fatura-eletricidade-março.pdf",
      "finalName": "fatura-eletricidade-março.pdf",
      "size": 13,
      "hash": null,
      "categoryId": "documents.finance.invoices",
      "confidence": 0.93,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T11:20:28.611Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "d0195349-aa54-4c21-b82f-02f84db5313b",
      "sessionId": "e6cefff0-b5bf-488a-867d-7d6b71889ea8",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/musica.mp3",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Audio/musica.mp3",
      "originalName": "musica.mp3",
      "finalName": "musica.mp3",
      "size": 7,
      "hash": null,
      "categoryId": "audio",
      "confidence": 0.92,
      "source": "extension",
      "ruleId": null,
      "createdAt": "2026-12-25T11:20:28.611Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "a5b9a6b6-733e-4923-8fdc-db470b8ddd67",
      "sessionId": "e6cefff0-b5bf-488a-867d-7d6b71889ea8",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/notas soltas.txt",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/saida/a/2026/notas soltas.txt",
      "originalName": "notas soltas.txt",
      "finalName": "notas soltas.txt",
      "size": 39,
      "hash": null,
      "categoryId": "documents.university",
      "confidence": 0.9,
      "source": "rule",
      "ruleId": "1c2445db-1317-4382-a7b8-fe5db641346e",
      "createdAt": "2026-12-25T11:20:28.611Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "4fb9e825-1245-430e-99a6-2e9d41344dcd",
      "sessionId": "e6cefff0-b5bf-488a-867d-7d6b71889ea8",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/relatorio trimestral.docx",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Documentos/Work/relatorio trimestral.docx",
      "originalName": "relatorio trimestral.docx",
      "finalName": "relatorio trimestral.docx",
      "size": 4,
      "hash": null,
      "categoryId": "documents.work",
      "confidence": 0.78,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T11:20:28.611Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "690e76c7-5dc3-4529-9dac-4ca5ed603d6e",
      "sessionId": "e6cefff0-b5bf-488a-867d-7d6b71889ea8",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/video ferias.mp4",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Videos/video ferias.mp4",
      "originalName": "video ferias.mp4",
      "finalName": "video ferias.mp4",
      "size": 4,
      "hash": null,
      "categoryId": "videos",
      "confidence": 0.92,
      "source": "extension",
      "ruleId": null,
      "createdAt": "2026-12-25T11:20:28.611Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    }
  ],
  "total": 12
});
check<T.Dashboard>({
  "hasData": true,
  "analyzedFiles": 13,
  "organizedFiles": 12,
  "monitoredLocations": 0,
  "totalLocations": 1,
  "reclaimable": 16,
  "duplicateGroups": 2,
  "oldFiles": 0,
  "oldFilesSize": 0,
  "largeFiles": 0,
  "largeFilesSize": 0,
  "indexedSize": 119,
  "lastSession": {
    "id": "e6cefff0-b5bf-488a-867d-7d6b71889ea8",
    "kind": "manual",
    "locationId": "6e749483-457e-4ccd-aef8-5f1b5122cc62",
    "locationName": "Demo 1",
    "startedAt": "2026-12-25T11:20:28.611Z",
    "finishedAt": "2026-12-25T11:20:28.631Z",
    "state": "completed",
    "analyzed": 14,
    "moved": 12,
    "skipped": 2,
    "errors": 0,
    "durationMs": 19,
    "rulesVersion": "b30a4b702e15",
    "undoable": 12
  },
  "nextRun": null,
  "recentOperations": [
    {
      "id": "6cf75805-7a2c-46ef-9c60-5b348b369b8d",
      "sessionId": "e6cefff0-b5bf-488a-867d-7d6b71889ea8",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/IMG_2041.jpg",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Images/Photos/IMG_2041.jpg",
      "originalName": "IMG_2041.jpg",
      "finalName": "IMG_2041.jpg",
      "size": 8,
      "hash": null,
      "categoryId": "images.photos",
      "confidence": 0.84,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T11:20:28.611Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "757e2414-3d68-4556-afd4-f68f14bf69fd",
      "sessionId": "e6cefff0-b5bf-488a-867d-7d6b71889ea8",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Instalador.dmg",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Installers/Instalador.dmg",
      "originalName": "Instalador.dmg",
      "finalName": "Instalador.dmg",
      "size": 4,
      "hash": null,
      "categoryId": "installers",
      "confidence": 0.92,
      "source": "extension",
      "ruleId": null,
      "createdAt": "2026-12-25T11:20:28.611Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "2a5f8537-6f39-4c3c-ba4b-78b8b5bfc045",
      "sessionId": "e6cefff0-b5bf-488a-867d-7d6b71889ea8",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Recibo ginásio.txt",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Documentos/Finance/Receipts/Recibo ginásio.txt",
      "originalName": "Recibo ginásio.txt",
      "finalName": "Recibo ginásio.txt",
      "size": 22,
      "hash": null,
      "categoryId": "documents.finance.receipts",
      "confidence": 0.92,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T11:20:28.611Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "c4bb94f8-2905-43b6-bf94-9d31fb74f14b",
      "sessionId": "e6cefff0-b5bf-488a-867d-7d6b71889ea8",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Screenshot 2026-01-10 at 10.00.00.png",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Images/Screenshots/Screenshot 2026-01-10 at 10.00.00.png",
      "originalName": "Screenshot 2026-01-10 at 10.00.00.png",
      "finalName": "Screenshot 2026-01-10 at 10.00.00.png",
      "size": 12,
      "hash": null,
      "categoryId": "images.screenshots",
      "confidence": 0.97,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T11:20:28.611Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "ffa2452a-836e-4aa3-aabd-d477833ed53b",
      "sessionId": "e6cefff0-b5bf-488a-867d-7d6b71889ea8",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/backup-site.zip",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Archives/Backups/backup-site.zip",
      "originalName": "backup-site.zip",
      "finalName": "backup-site.zip",
      "size": 8,
      "hash": null,
      "categoryId": "archives.backups",
      "confidence": 0.88,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T11:20:28.611Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "8300f3cf-27a1-4d53-bb5c-f341f1b43174",
      "sessionId": "e6cefff0-b5bf-488a-867d-7d6b71889ea8",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/copia.jpg",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Images/copia.jpg",
      "originalName": "copia.jpg",
      "finalName": "copia.jpg",
      "size": 8,
      "hash": null,
      "categoryId": "images",
      "confidence": 0.7,
      "source": "extension",
      "ruleId": null,
      "createdAt": "2026-12-25T11:20:28.611Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "074d276c-0b7f-493d-aa94-6bf834937d65",
      "sessionId": "e6cefff0-b5bf-488a-867d-7d6b71889ea8",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/dados.xyz123",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Unsorted/dados.xyz123",
      "originalName": "dados.xyz123",
      "finalName": "dados.xyz123",
      "size": 20,
      "hash": null,
      "categoryId": "unknown",
      "confidence": 0.0,
      "source": "fallback",
      "ruleId": null,
      "createdAt": "2026-12-25T11:20:28.611Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "b034b8ad-d8a1-4dcd-8752-e153ba6bcee1",
      "sessionId": "e6cefff0-b5bf-488a-867d-7d6b71889ea8",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/fatura-eletricidade-março.pdf",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Documentos/Finance/Invoices/fatura-eletricidade-março.pdf",
      "originalName": "fatura-eletricidade-março.pdf",
      "finalName": "fatura-eletricidade-março.pdf",
      "size": 13,
      "hash": null,
      "categoryId": "documents.finance.invoices",
      "confidence": 0.93,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T11:20:28.611Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    }
  ],
  "recoveryPending": 0,
  "byCategory": [
    {
      "categoryId": "unknown",
      "size": 27,
      "count": 2
    },
    {
      "categoryId": "documents.finance.receipts",
      "size": 22,
      "count": 1
    },
    {
      "categoryId": "documents.finance.invoices",
      "size": 13,
      "count": 1
    },
    {
      "categoryId": "images.screenshots",
      "size": 12,
      "count": 1
    },
    {
      "categoryId": "images.photos",
      "size": 8,
      "count": 1
    },
    {
      "categoryId": "images",
      "size": 8,
      "count": 1
    },
    {
      "categoryId": "archives.backups",
      "size": 8,
      "count": 1
    },
    {
      "categoryId": "audio",
      "size": 7,
      "count": 1
    },
    {
      "categoryId": "videos",
      "size": 4,
      "count": 1
    },
    {
      "categoryId": "installers",
      "size": 4,
      "count": 1
    },
    {
      "categoryId": "documents.work",
      "size": 4,
      "count": 1
    },
    {
      "categoryId": "projects.code",
      "size": 2,
      "count": 1
    }
  ],
  "byExtension": [
    {
      "extension": "txt",
      "size": 22,
      "count": 1
    },
    {
      "extension": "xyz123",
      "size": 20,
      "count": 1
    },
    {
      "extension": "jpg",
      "size": 16,
      "count": 2
    },
    {
      "extension": "pdf",
      "size": 13,
      "count": 1
    },
    {
      "extension": "png",
      "size": 12,
      "count": 1
    },
    {
      "extension": "zip",
      "size": 8,
      "count": 1
    },
    {
      "extension": "mp3",
      "size": 7,
      "count": 1
    },
    {
      "extension": "crdownload",
      "size": 7,
      "count": 1
    },
    {
      "extension": "mp4",
      "size": 4,
      "count": 1
    },
    {
      "extension": "docx",
      "size": 4,
      "count": 1
    },
    {
      "extension": "dmg",
      "size": 4,
      "count": 1
    }
  ],
  "activity": [
    {
      "day": "2026-12-25",
      "moved": 12,
      "local": 12,
      "ai": 0
    }
  ],
  "volumes": [
    {
      "mountPoint": "/",
      "total": 494384795648,
      "available": 315394297856
    }
  ],
  "ai": {
    "hasKey": false,
    "enabled": false,
    "state": "disabled",
    "lastError": null,
    "today": 0,
    "month": 0,
    "minute": 0,
    "cacheEntries": 0
  },
  "monitoringPaused": false
});
check<T.StorageOverview>({
  "volumes": [
    {
      "mountPoint": "/",
      "total": 494384795648,
      "available": 315394289664
    }
  ],
  "indexedSize": 119,
  "indexedAllocated": 53248,
  "indexedFiles": 13,
  "byCategory": [
    {
      "categoryId": "unknown",
      "size": 27,
      "count": 2
    },
    {
      "categoryId": "documents.finance.receipts",
      "size": 22,
      "count": 1
    },
    {
      "categoryId": "documents.finance.invoices",
      "size": 13,
      "count": 1
    },
    {
      "categoryId": "images.screenshots",
      "size": 12,
      "count": 1
    },
    {
      "categoryId": "images.photos",
      "size": 8,
      "count": 1
    },
    {
      "categoryId": "images",
      "size": 8,
      "count": 1
    },
    {
      "categoryId": "archives.backups",
      "size": 8,
      "count": 1
    },
    {
      "categoryId": "audio",
      "size": 7,
      "count": 1
    },
    {
      "categoryId": "videos",
      "size": 4,
      "count": 1
    },
    {
      "categoryId": "installers",
      "size": 4,
      "count": 1
    },
    {
      "categoryId": "documents.work",
      "size": 4,
      "count": 1
    },
    {
      "categoryId": "projects.code",
      "size": 2,
      "count": 1
    }
  ],
  "byExtension": [
    {
      "extension": "txt",
      "size": 22,
      "count": 1
    },
    {
      "extension": "xyz123",
      "size": 20,
      "count": 1
    },
    {
      "extension": "jpg",
      "size": 16,
      "count": 2
    },
    {
      "extension": "pdf",
      "size": 13,
      "count": 1
    },
    {
      "extension": "png",
      "size": 12,
      "count": 1
    },
    {
      "extension": "zip",
      "size": 8,
      "count": 1
    },
    {
      "extension": "mp3",
      "size": 7,
      "count": 1
    },
    {
      "extension": "crdownload",
      "size": 7,
      "count": 1
    },
    {
      "extension": "mp4",
      "size": 4,
      "count": 1
    },
    {
      "extension": "docx",
      "size": 4,
      "count": 1
    },
    {
      "extension": "dmg",
      "size": 4,
      "count": 1
    }
  ],
  "byLocation": [
    {
      "locationId": "6e749483-457e-4ccd-aef8-5f1b5122cc62",
      "size": 119,
      "count": 13
    }
  ],
  "lastIndexedAt": "2026-12-25T11:20:12.520Z"
});
check<T.StorageNode[]>([
  {
    "name": "Demo 1",
    "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1",
    "size": 119,
    "allocated": 53248,
    "fileCount": 13,
    "isDir": true
  }
]);
check<T.SearchHit[]>([
  {
    "file": {
      "accessedAt": "2026-12-25T11:20:12.468Z",
      "allocated": 4096,
      "categoryId": "documents.finance.invoices",
      "createdAt": "2026-11-15T11:20:12.468Z",
      "extension": "pdf",
      "id": 5,
      "kind": "file",
      "locationId": "6e749483-457e-4ccd-aef8-5f1b5122cc62",
      "modifiedAt": "2026-11-15T11:20:12.468Z",
      "name": "fatura-eletricidade-março.pdf",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Documentos/Finance/Invoices/fatura-eletricidade-março.pdf",
      "protected": false,
      "protectedReason": null,
      "size": 13
    },
    "score": 0.92,
    "type": "file"
  },
  {
    "id": "b034b8ad-d8a1-4dcd-8752-e153ba6bcee1",
    "route": "/history",
    "score": 0.4,
    "subtitle": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1/Documentos/Finance/Invoices/fatura-eletricidade-março.pdf",
    "title": "fatura-eletricidade-março.pdf",
    "type": "operation"
  }
]);
check<T.Category[]>([
  {
    "id": "documents",
    "parentId": null,
    "namePt": "Documentos",
    "nameEn": "Documents",
    "customName": null,
    "icon": "file-text",
    "color": "#6366F1",
    "builtin": true,
    "fileCount": 0,
    "totalSize": 0
  },
  {
    "id": "documents.finance",
    "parentId": "documents",
    "namePt": "Finanças",
    "nameEn": "Finance",
    "customName": null,
    "icon": "landmark",
    "color": "#22C55E",
    "builtin": true,
    "fileCount": 0,
    "totalSize": 0
  },
  {
    "id": "documents.finance.invoices",
    "parentId": "documents.finance",
    "namePt": "Faturas",
    "nameEn": "Invoices",
    "customName": null,
    "icon": "receipt-text",
    "color": "#16A34A",
    "builtin": true,
    "fileCount": 1,
    "totalSize": 13
  },
  {
    "id": "documents.finance.receipts",
    "parentId": "documents.finance",
    "namePt": "Recibos",
    "nameEn": "Receipts",
    "customName": null,
    "icon": "receipt",
    "color": "#4ADE80",
    "builtin": true,
    "fileCount": 1,
    "totalSize": 22
  },
  {
    "id": "documents.work",
    "parentId": "documents",
    "namePt": "Trabalho",
    "nameEn": "Work",
    "customName": null,
    "icon": "briefcase",
    "color": "#0EA5E9",
    "builtin": true,
    "fileCount": 1,
    "totalSize": 4
  },
  {
    "id": "documents.cv",
    "parentId": "documents",
    "namePt": "Currículos",
    "nameEn": "Resumes",
    "customName": null,
    "icon": "id-card",
    "color": "#0284C7",
    "builtin": true,
    "fileCount": 0,
    "totalSize": 0
  }
]);
check<T.ExtensionInfo[]>([
  {
    "extension": "jpg",
    "mime": "image/jpeg",
    "categoryId": "images",
    "defaultCategoryId": "images",
    "overridden": false,
    "ignored": false,
    "protected": false,
    "localContent": true,
    "aiAllowed": true,
    "fileCount": 2,
    "totalSize": 16,
    "ruleCount": 0
  },
  {
    "extension": "crdownload",
    "mime": null,
    "categoryId": "unknown",
    "defaultCategoryId": "unknown",
    "overridden": false,
    "ignored": false,
    "protected": false,
    "localContent": true,
    "aiAllowed": true,
    "fileCount": 1,
    "totalSize": 7,
    "ruleCount": 0
  },
  {
    "extension": "dmg",
    "mime": "application/x-apple-diskimage",
    "categoryId": "installers",
    "defaultCategoryId": "installers",
    "overridden": false,
    "ignored": false,
    "protected": false,
    "localContent": true,
    "aiAllowed": true,
    "fileCount": 1,
    "totalSize": 4,
    "ruleCount": 0
  },
  {
    "extension": "docx",
    "mime": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "categoryId": "documents",
    "defaultCategoryId": "documents",
    "overridden": false,
    "ignored": false,
    "protected": false,
    "localContent": true,
    "aiAllowed": true,
    "fileCount": 1,
    "totalSize": 4,
    "ruleCount": 0
  }
]);
check<T.Report>({
  "id": "795ef9e8-5017-45ea-8d31-235b67b64a7f",
  "from": "2000-01-01T00:00:00.000Z",
  "to": "2100-01-01T00:00:00.000Z",
  "createdAt": "2026-12-25T11:20:28.661Z",
  "sessionIds": [
    "e6cefff0-b5bf-488a-867d-7d6b71889ea8"
  ],
  "locations": [
    "Demo 1"
  ],
  "analyzed": 14,
  "moved": 12,
  "skipped": 2,
  "errors": 0,
  "conflicts": 0,
  "categories": [
    {
      "categoryId": "videos",
      "count": 1
    },
    {
      "categoryId": "unknown",
      "count": 1
    },
    {
      "categoryId": "installers",
      "count": 1
    },
    {
      "categoryId": "images.screenshots",
      "count": 1
    },
    {
      "categoryId": "images.photos",
      "count": 1
    },
    {
      "categoryId": "images",
      "count": 1
    },
    {
      "categoryId": "documents.work",
      "count": 1
    },
    {
      "categoryId": "documents.university",
      "count": 1
    },
    {
      "categoryId": "documents.finance.receipts",
      "count": 1
    },
    {
      "categoryId": "documents.finance.invoices",
      "count": 1
    },
    {
      "categoryId": "audio",
      "count": 1
    },
    {
      "categoryId": "archives.backups",
      "count": 1
    }
  ],
  "duplicateGroups": 2,
  "aiRequests": 0,
  "durationMs": 19,
  "sessions": [
    {
      "id": "e6cefff0-b5bf-488a-867d-7d6b71889ea8",
      "kind": "manual",
      "locationId": "6e749483-457e-4ccd-aef8-5f1b5122cc62",
      "locationName": "Demo 1",
      "startedAt": "2026-12-25T11:20:28.611Z",
      "finishedAt": "2026-12-25T11:20:28.631Z",
      "state": "completed",
      "analyzed": 14,
      "moved": 12,
      "skipped": 2,
      "errors": 0,
      "durationMs": 19,
      "rulesVersion": "b30a4b702e15",
      "undoable": 12
    }
  ]
});
check<T.UndoOutcome>({
  "reverted": 12,
  "skipped": [],
  "sessionId": "1cffb15b-f560-4ff6-a73a-15f441d581f6"
});
check<T.UndoOutcome>({
  "reverted": 12,
  "skipped": [
    {
      "operationId": "x",
      "name": "x",
      "error": {
        "code": "file_changed",
        "message": ""
      }
    }
  ],
  "sessionId": "1cffb15b-f560-4ff6-a73a-15f441d581f6"
});
check<T.Page<T.Notification> & { unread: number }>({
  "items": [
    {
      "count": 1,
      "createdAt": "2026-12-25T11:20:28.631Z",
      "id": "d04fa242-e19d-4486-a349-bb1fab949a18",
      "kind": "organize_done",
      "locationId": "6e749483-457e-4ccd-aef8-5f1b5122cc62",
      "params": {
        "errors": "0",
        "location": "Demo 1",
        "moved": "12",
        "skipped": "0"
      },
      "read": false,
      "route": "/history",
      "severity": "success",
      "titleKey": "notifications.kinds.organize_done"
    }
  ],
  "total": 1,
  "unread": 1
});
check<T.BackupInfo>({
  "id": "20261225T112028674-manual",
  "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/backups/20261225T112028674-manual.db",
  "createdAt": "2026-12-25T11:20:28.676Z",
  "size": 286720,
  "valid": true,
  "schemaVersion": 1,
  "automatic": false
});
check<T.ImportPreview>({
  "token": "e01363e4-a7ca-4791-9be6-97d150647d8a",
  "formatVersion": 1,
  "rules": 1,
  "categories": 0,
  "profiles": 0,
  "locations": 1,
  "hasSettings": true,
  "newLocations": [],
  "keptLocations": [
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/sandbox/Demo 1"
  ],
  "newDestinations": [],
  "warnings": []
});
check<T.Diagnostics>({
  "version": "0",
  "os": "macOS 26.5.2",
  "arch": "aarch64",
  "dbPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpkogiOH/d/flowdesk-dev.db",
  "dbSize": 4096,
  "dbOk": true,
  "schemaVersion": 1,
  "journalMode": "wal",
  "watcherActive": false,
  "watchedLocations": 0,
  "ai": {
    "hasKey": false,
    "enabled": false,
    "state": "disabled",
    "lastError": null,
    "today": 0,
    "month": 0,
    "minute": 0,
    "cacheEntries": 0
  },
  "locations": [
    {
      "id": "6e749483-457e-4ccd-aef8-5f1b5122cc62",
      "name": "Demo 1",
      "status": "ok",
      "detail": null
    }
  ],
  "runningTasks": 0,
  "recentErrors": [
    {
      "timestamp": "2026-12-25T11:20:28.699Z",
      "level": "ERROR",
      "target": "t",
      "message": "m"
    }
  ],
  "diskAvailable": 315392937984,
  "lastBackupAt": "2026-12-25T11:20:28.676Z",
  "onBattery": false
});
check<T.RecoveryItem[]>([]);
