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
    "id": "9c861235-9980-42c3-b30c-665021e3d3b8",
    "name": "r",
    "description": "",
    "enabled": true,
    "priority": 1,
    "locationIds": [
      "e787832a-f436-4982-b751-5e5d26a1cb70"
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
        "destinationId": "d09f9ebf-6f23-4d28-bab6-5160fcab138b",
        "subfolder": "a"
      },
      {
        "type": "groupByDate",
        "by": "year"
      }
    ],
    "createdAt": "2026-12-25T17:38:26.588Z",
    "lastRunAt": null,
    "affectedCount": 0
  }
]);
check<T.RuleConflict[]>([]);
check<T.AuthorizedDestination[]>([
  {
    "id": "d09f9ebf-6f23-4d28-bab6-5160fcab138b",
    "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/saida",
    "label": "saida",
    "kind": "custom",
    "exists": true,
    "unconfirmed": false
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
  "id": "e795bf87-7c75-428c-a39a-4db79fb24a70",
  "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
  "createdAt": "2026-12-25T17:38:26.625Z",
  "items": [
    {
      "id": 1,
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/projeto-demo",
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
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/transferencia.pdf.crdownload",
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
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/IMG_2041.jpg",
      "name": "IMG_2041.jpg",
      "size": 8,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Images/Photos/IMG_2041.jpg",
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
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Instalador.dmg",
      "name": "Instalador.dmg",
      "size": 4,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Installers/Instalador.dmg",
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
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Recibo ginásio.txt",
      "name": "Recibo ginásio.txt",
      "size": 22,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Documentos/Finance/Receipts/Recibo ginásio.txt",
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
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Screenshot 2026-01-10 at 10.00.00.png",
      "name": "Screenshot 2026-01-10 at 10.00.00.png",
      "size": 12,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Images/Screenshots/Screenshot 2026-01-10 at 10.00.00.png",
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
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/backup-site.zip",
      "name": "backup-site.zip",
      "size": 8,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Archives/Backups/backup-site.zip",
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
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/copia.jpg",
      "name": "copia.jpg",
      "size": 8,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Images/copia.jpg",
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
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/dados.xyz123",
      "name": "dados.xyz123",
      "size": 20,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Unsorted/dados.xyz123",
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
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/fatura-eletricidade-março.pdf",
      "name": "fatura-eletricidade-março.pdf",
      "size": 13,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Documentos/Finance/Invoices/fatura-eletricidade-março.pdf",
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
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/musica.mp3",
      "name": "musica.mp3",
      "size": 7,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Audio/musica.mp3",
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
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/notas soltas.txt",
      "name": "notas soltas.txt",
      "size": 39,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/saida/a/2026/notas soltas.txt",
      "categoryId": "documents.university",
      "confidence": 0.9,
      "source": "rule",
      "reason": {
        "code": "rule_match",
        "params": {
          "rule": "r"
        }
      },
      "ruleId": "9c861235-9980-42c3-b30c-665021e3d3b8",
      "renamed": false,
      "lowConfidence": false,
      "unknown": false
    },
    {
      "id": 13,
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/relatorio trimestral.docx",
      "name": "relatorio trimestral.docx",
      "size": 4,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Documentos/Work/relatorio trimestral.docx",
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
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/video ferias.mp4",
      "name": "video ferias.mp4",
      "size": 4,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Videos/video ferias.mp4",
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
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Archives",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Archives/Backups",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Audio",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Documentos/Finance",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Documentos/Finance/Invoices",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Documentos/Finance/Receipts",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Documentos/Work",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Images",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Images/Photos",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Images/Screenshots",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Installers",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Unsorted",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Videos",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/saida/a",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/saida/a/2026"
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
  "id": "5974267f-720e-492e-9343-13ec0fe932d0",
  "kind": "simulate",
  "state": "completed",
  "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
  "stage": "done",
  "processed": 11,
  "total": 12,
  "startedAt": "2026-12-25T17:38:26.598Z",
  "finishedAt": "2026-12-25T17:38:26.625Z",
  "elapsedMs": 27,
  "etaMs": null,
  "errorCount": 0,
  "error": null,
  "canPause": true,
  "canCancel": true,
  "resultId": "e795bf87-7c75-428c-a39a-4db79fb24a70"
});
check<T.DuplicateSummary>({
  "groups": 2,
  "files": 5,
  "reclaimable": 16,
  "lastRunAt": "2026-12-25T17:38:26.636Z",
  "skippedLarge": 0
});
check<T.Page<T.DuplicateGroup>>({
  "items": [
    {
      "id": "16b4c364-d154-44f9-807f-5c1f4683723d",
      "size": 8,
      "hash": "cc3ea5208643343e51c6177224823d8607d2f7debf4774b36e55f342b988d0d9",
      "reclaimable": 8,
      "entries": [
        {
          "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/IMG_2041.jpg",
          "name": "IMG_2041.jpg",
          "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
          "createdAt": "2026-11-15T17:38:26.576Z",
          "modifiedAt": "2026-11-15T17:38:26.576Z",
          "hardLink": false
        },
        {
          "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/copia.jpg",
          "name": "copia.jpg",
          "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
          "createdAt": "2026-11-15T17:38:26.576Z",
          "modifiedAt": "2026-11-15T17:38:26.576Z",
          "hardLink": false
        }
      ]
    },
    {
      "id": "9a1585cb-90da-4a5a-9ff2-85df88c319cf",
      "size": 4,
      "hash": "811717648744df4f18656c5f4a833b7b09a90be78205a0e0eeff8b9dbb0202fe",
      "reclaimable": 8,
      "entries": [
        {
          "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Instalador.dmg",
          "name": "Instalador.dmg",
          "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
          "createdAt": "2026-11-15T17:38:26.576Z",
          "modifiedAt": "2026-11-15T17:38:26.576Z",
          "hardLink": false
        },
        {
          "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/relatorio trimestral.docx",
          "name": "relatorio trimestral.docx",
          "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
          "createdAt": "2026-11-15T17:38:26.576Z",
          "modifiedAt": "2026-11-15T17:38:26.576Z",
          "hardLink": false
        },
        {
          "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/video ferias.mp4",
          "name": "video ferias.mp4",
          "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
          "createdAt": "2026-11-15T17:38:26.576Z",
          "modifiedAt": "2026-11-15T17:38:26.576Z",
          "hardLink": false
        }
      ]
    }
  ],
  "total": 2
});
check<T.SimilarSummary>({
  "groups": 1,
  "files": 2,
  "lastRunAt": "2026-12-25T17:38:26.643Z"
});
check<T.Page<T.SimilarGroup>>({
  "items": [
    {
      "id": "441293db-84ff-449c-a10f-b4340ebecf7a",
      "kind": "name",
      "score": null,
      "entries": [
        {
          "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/maquete.zip",
          "name": "maquete.zip",
          "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
          "size": 3000,
          "modifiedAt": "2026-12-25T17:38:26.638Z",
          "score": null
        },
        {
          "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/maquete v2.zip",
          "name": "maquete v2.zip",
          "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
          "size": 2900,
          "modifiedAt": "2026-12-25T17:38:26.638Z",
          "score": null
        }
      ]
    }
  ],
  "total": 1
});
check<T.SpaceOverview | null>({
  "scanId": "ef7e873c-029d-49c5-a5ff-f056a4b6488a",
  "rootPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1",
  "scannedAt": "2026-12-25T17:38:26.645Z",
  "size": 65536,
  "files": 17,
  "folders": 4,
  "unreadable": 0,
  "volume": {
    "mountPoint": "/",
    "total": 494384795648,
    "available": 298028302336
  },
  "types": [
    {
      "extension": "zip",
      "group": "archives",
      "size": 12288,
      "count": 3
    },
    {
      "extension": "jpg",
      "group": "images",
      "size": 8192,
      "count": 2
    },
    {
      "extension": "txt",
      "group": "documents",
      "size": 8192,
      "count": 2
    },
    {
      "extension": "crdownload",
      "group": "other",
      "size": 4096,
      "count": 1
    },
    {
      "extension": "mp3",
      "group": "audio",
      "size": 4096,
      "count": 1
    },
    {
      "extension": "dmg",
      "group": "installers",
      "size": 4096,
      "count": 1
    },
    {
      "extension": "pdf",
      "group": "documents",
      "size": 4096,
      "count": 1
    },
    {
      "extension": "xyz123",
      "group": "other",
      "size": 4096,
      "count": 1
    },
    {
      "extension": "docx",
      "group": "documents",
      "size": 4096,
      "count": 1
    },
    {
      "extension": "png",
      "group": "images",
      "size": 4096,
      "count": 1
    },
    {
      "extension": "mp4",
      "group": "videos",
      "size": 4096,
      "count": 1
    },
    {
      "extension": "json",
      "group": "projects",
      "size": 4096,
      "count": 1
    },
    {
      "extension": "js",
      "group": "projects",
      "size": 0,
      "count": 1
    }
  ],
  "largest": [],
  "suggestions": []
});
check<T.SpaceLevel>({
  "id": 0,
  "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1",
  "size": 65536,
  "files": 17,
  "crumbs": [
    {
      "id": 0,
      "name": "Demo 1"
    }
  ],
  "items": [
    {
      "id": 3,
      "name": "",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1",
      "kind": "rest",
      "size": 61440,
      "files": 15,
      "modifiedAt": null,
      "blocked": "rest"
    },
    {
      "id": 2,
      "name": "projeto-demo",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/projeto-demo",
      "kind": "folder",
      "size": 4096,
      "files": 2,
      "modifiedAt": "2026-12-25T17:38:26.576Z",
      "blocked": "flowdesk"
    },
    {
      "id": 1,
      "name": "Documentos",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Documentos",
      "kind": "folder",
      "size": 0,
      "files": 0,
      "modifiedAt": "2026-12-25T17:38:26.577Z",
      "blocked": "flowdesk"
    }
  ],
  "map": [
    {
      "id": null,
      "name": "",
      "size": 61440,
      "kind": "rest",
      "group": "other",
      "children": []
    },
    {
      "id": 2,
      "name": "projeto-demo",
      "size": 4096,
      "kind": "folder",
      "group": "",
      "children": [
        {
          "id": null,
          "name": "",
          "size": 4096,
          "kind": "rest",
          "group": "other",
          "children": []
        }
      ]
    }
  ]
});
check<T.SpaceTrashOutcome>({
  "moved": 1,
  "size": 2,
  "failed": [
    {
      "name": "x",
      "error": {
        "code": "file_changed",
        "message": ""
      }
    }
  ]
});
check<T.BackupFolder>({
  "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/backups",
  "custom": false,
  "available": true
});
check<T.Page<T.FileEntry>>({
  "items": [
    {
      "id": 16,
      "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/maquete.zip",
      "name": "maquete.zip",
      "extension": "zip",
      "kind": "file",
      "size": 3000,
      "allocated": 4096,
      "createdAt": "2026-12-25T17:38:26.638Z",
      "modifiedAt": "2026-12-25T17:38:26.638Z",
      "accessedAt": "2026-12-25T17:38:26.638Z",
      "categoryId": "archives",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 15,
      "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/maquete v2.zip",
      "name": "maquete v2.zip",
      "extension": "zip",
      "kind": "file",
      "size": 2900,
      "allocated": 4096,
      "createdAt": "2026-12-25T17:38:26.638Z",
      "modifiedAt": "2026-12-25T17:38:26.638Z",
      "accessedAt": "2026-12-25T17:38:26.638Z",
      "categoryId": "archives",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 6,
      "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/notas soltas.txt",
      "name": "notas soltas.txt",
      "extension": "txt",
      "kind": "file",
      "size": 39,
      "allocated": 4096,
      "createdAt": "2026-11-15T17:38:26.576Z",
      "modifiedAt": "2026-11-15T17:38:26.576Z",
      "accessedAt": "2026-12-25T17:38:26.577Z",
      "categoryId": "documents",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 4,
      "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Recibo ginásio.txt",
      "name": "Recibo ginásio.txt",
      "extension": "txt",
      "kind": "file",
      "size": 22,
      "allocated": 4096,
      "createdAt": "2026-11-15T17:38:26.576Z",
      "modifiedAt": "2026-11-15T17:38:26.576Z",
      "accessedAt": "2026-12-25T17:38:26.576Z",
      "categoryId": "documents.finance.receipts",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 10,
      "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/dados.xyz123",
      "name": "dados.xyz123",
      "extension": "xyz123",
      "kind": "file",
      "size": 20,
      "allocated": 4096,
      "createdAt": "2026-11-15T17:38:26.576Z",
      "modifiedAt": "2026-11-15T17:38:26.576Z",
      "accessedAt": "2026-12-25T17:38:26.577Z",
      "categoryId": "unknown",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 5,
      "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/fatura-eletricidade-março.pdf",
      "name": "fatura-eletricidade-março.pdf",
      "extension": "pdf",
      "kind": "file",
      "size": 13,
      "allocated": 4096,
      "createdAt": "2026-11-15T17:38:26.576Z",
      "modifiedAt": "2026-11-15T17:38:26.576Z",
      "accessedAt": "2026-12-25T17:38:26.576Z",
      "categoryId": "documents.finance.invoices",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 9,
      "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Screenshot 2026-01-10 at 10.00.00.png",
      "name": "Screenshot 2026-01-10 at 10.00.00.png",
      "extension": "png",
      "kind": "file",
      "size": 12,
      "allocated": 4096,
      "createdAt": "2026-11-15T17:38:26.576Z",
      "modifiedAt": "2026-11-15T17:38:26.576Z",
      "accessedAt": "2026-12-25T17:38:26.576Z",
      "categoryId": "images.screenshots",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 1,
      "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/backup-site.zip",
      "name": "backup-site.zip",
      "extension": "zip",
      "kind": "file",
      "size": 8,
      "allocated": 4096,
      "createdAt": "2026-11-15T17:38:26.576Z",
      "modifiedAt": "2026-11-15T17:38:26.576Z",
      "accessedAt": "2026-12-25T17:38:26.577Z",
      "categoryId": "archives.backups",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 11,
      "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/IMG_2041.jpg",
      "name": "IMG_2041.jpg",
      "extension": "jpg",
      "kind": "file",
      "size": 8,
      "allocated": 4096,
      "createdAt": "2026-11-15T17:38:26.576Z",
      "modifiedAt": "2026-11-15T17:38:26.576Z",
      "accessedAt": "2026-12-25T17:38:26.577Z",
      "categoryId": "images.photos",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 12,
      "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/copia.jpg",
      "name": "copia.jpg",
      "extension": "jpg",
      "kind": "file",
      "size": 8,
      "allocated": 4096,
      "createdAt": "2026-11-15T17:38:26.576Z",
      "modifiedAt": "2026-11-15T17:38:26.576Z",
      "accessedAt": "2026-12-25T17:38:26.577Z",
      "categoryId": "images",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 3,
      "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/transferencia.pdf.crdownload",
      "name": "transferencia.pdf.crdownload",
      "extension": "crdownload",
      "kind": "file",
      "size": 7,
      "allocated": 4096,
      "createdAt": "2026-11-15T17:38:26.576Z",
      "modifiedAt": "2026-11-15T17:38:26.576Z",
      "accessedAt": "2026-12-25T17:38:26.577Z",
      "categoryId": "unknown",
      "protected": true,
      "protectedReason": "incomplete_download"
    },
    {
      "id": 14,
      "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/musica.mp3",
      "name": "musica.mp3",
      "extension": "mp3",
      "kind": "file",
      "size": 7,
      "allocated": 4096,
      "createdAt": "2026-11-15T17:38:26.576Z",
      "modifiedAt": "2026-11-15T17:38:26.576Z",
      "accessedAt": "2026-12-25T17:38:26.577Z",
      "categoryId": "audio",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 2,
      "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/video ferias.mp4",
      "name": "video ferias.mp4",
      "extension": "mp4",
      "kind": "file",
      "size": 4,
      "allocated": 4096,
      "createdAt": "2026-11-15T17:38:26.576Z",
      "modifiedAt": "2026-11-15T17:38:26.576Z",
      "accessedAt": "2026-12-25T17:38:26.577Z",
      "categoryId": "videos",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 7,
      "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Instalador.dmg",
      "name": "Instalador.dmg",
      "extension": "dmg",
      "kind": "file",
      "size": 4,
      "allocated": 4096,
      "createdAt": "2026-11-15T17:38:26.576Z",
      "modifiedAt": "2026-11-15T17:38:26.576Z",
      "accessedAt": "2026-12-25T17:38:26.577Z",
      "categoryId": "installers",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 13,
      "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/relatorio trimestral.docx",
      "name": "relatorio trimestral.docx",
      "extension": "docx",
      "kind": "file",
      "size": 4,
      "allocated": 4096,
      "createdAt": "2026-11-15T17:38:26.576Z",
      "modifiedAt": "2026-11-15T17:38:26.576Z",
      "accessedAt": "2026-12-25T17:38:26.577Z",
      "categoryId": "documents.work",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 8,
      "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/projeto-demo",
      "name": "projeto-demo",
      "extension": "",
      "kind": "project",
      "size": 2,
      "allocated": 4096,
      "createdAt": "2026-12-25T17:38:26.576Z",
      "modifiedAt": "2026-12-25T17:38:26.576Z",
      "accessedAt": "2026-12-25T17:38:26.632Z",
      "categoryId": "projects.code",
      "protected": true,
      "protectedReason": "project"
    }
  ],
  "total": 16
});
check<T.Preview>({
  "kind": "text",
  "name": "notas soltas.txt",
  "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/notas soltas.txt",
  "size": 39,
  "mime": "text/plain",
  "createdAt": "2026-11-15T17:38:26.576Z",
  "modifiedAt": "2026-11-15T17:38:26.576Z",
  "text": "unidade curricular docente bibliografia",
  "truncated": false,
  "dataUrl": null,
  "metadata": {}
});
check<T.Preview>({
  "kind": "none",
  "name": "backup-site.zip",
  "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/backup-site.zip",
  "size": 8,
  "mime": "application/zip",
  "createdAt": "2026-11-15T17:38:26.576Z",
  "modifiedAt": "2026-11-15T17:38:26.576Z",
  "text": null,
  "truncated": false,
  "dataUrl": null,
  "metadata": {}
});
check<T.Preview>({
  "kind": "none",
  "name": "dados.xyz123",
  "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/dados.xyz123",
  "size": 20,
  "mime": null,
  "createdAt": "2026-11-15T17:38:26.576Z",
  "modifiedAt": "2026-11-15T17:38:26.576Z",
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
    "id": "e787832a-f436-4982-b751-5e5d26a1cb70",
    "name": "Demo 1",
    "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1",
    "icon": "folder",
    "kind": "custom",
    "enabled": true,
    "favorite": false,
    "status": "ok",
    "statusDetail": null,
    "fileCount": 16,
    "totalSize": 6058,
    "lastScanAt": "2026-12-25T17:38:26.640Z",
    "lastOrganizedAt": "2026-12-25T17:38:42.747Z",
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
      "id": "a032e886-09e8-49db-a580-173bd5887add",
      "kind": "manual",
      "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
      "locationName": "Demo 1",
      "startedAt": "2026-12-25T17:38:42.726Z",
      "finishedAt": "2026-12-25T17:38:42.747Z",
      "state": "completed",
      "analyzed": 16,
      "moved": 14,
      "skipped": 2,
      "errors": 0,
      "durationMs": 20,
      "rulesVersion": "39f7e5ba0dfc",
      "undoable": 14
    }
  ],
  "total": 1
});
check<T.Page<T.Operation>>({
  "items": [
    {
      "id": "04794fdb-b9dc-4f26-b820-e630b45df4d3",
      "sessionId": "a032e886-09e8-49db-a580-173bd5887add",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/IMG_2041.jpg",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Images/Photos/IMG_2041.jpg",
      "originalName": "IMG_2041.jpg",
      "finalName": "IMG_2041.jpg",
      "size": 8,
      "hash": null,
      "categoryId": "images.photos",
      "confidence": 0.84,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T17:38:42.726Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "a83b4020-53ee-41cd-b399-36d4876bdc11",
      "sessionId": "a032e886-09e8-49db-a580-173bd5887add",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Instalador.dmg",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Installers/Instalador.dmg",
      "originalName": "Instalador.dmg",
      "finalName": "Instalador.dmg",
      "size": 4,
      "hash": null,
      "categoryId": "installers",
      "confidence": 0.92,
      "source": "extension",
      "ruleId": null,
      "createdAt": "2026-12-25T17:38:42.726Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "e8407128-1f8e-48c7-bd2e-f48e1dd2bef6",
      "sessionId": "a032e886-09e8-49db-a580-173bd5887add",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Recibo ginásio.txt",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Documentos/Finance/Receipts/Recibo ginásio.txt",
      "originalName": "Recibo ginásio.txt",
      "finalName": "Recibo ginásio.txt",
      "size": 22,
      "hash": null,
      "categoryId": "documents.finance.receipts",
      "confidence": 0.92,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T17:38:42.726Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "234a7820-a068-4d1b-86ba-80268552f480",
      "sessionId": "a032e886-09e8-49db-a580-173bd5887add",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Screenshot 2026-01-10 at 10.00.00.png",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Images/Screenshots/Screenshot 2026-01-10 at 10.00.00.png",
      "originalName": "Screenshot 2026-01-10 at 10.00.00.png",
      "finalName": "Screenshot 2026-01-10 at 10.00.00.png",
      "size": 12,
      "hash": null,
      "categoryId": "images.screenshots",
      "confidence": 0.97,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T17:38:42.726Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "d2223121-a6b3-4a61-95cf-f1b9170d271e",
      "sessionId": "a032e886-09e8-49db-a580-173bd5887add",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/backup-site.zip",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Archives/Backups/backup-site.zip",
      "originalName": "backup-site.zip",
      "finalName": "backup-site.zip",
      "size": 8,
      "hash": null,
      "categoryId": "archives.backups",
      "confidence": 0.88,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T17:38:42.726Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "09dd56dc-a294-44d7-907a-80fc0d325256",
      "sessionId": "a032e886-09e8-49db-a580-173bd5887add",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/copia.jpg",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Images/copia.jpg",
      "originalName": "copia.jpg",
      "finalName": "copia.jpg",
      "size": 8,
      "hash": null,
      "categoryId": "images",
      "confidence": 0.7,
      "source": "extension",
      "ruleId": null,
      "createdAt": "2026-12-25T17:38:42.726Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "ba66922d-6d83-4d28-8a88-c9e293379a09",
      "sessionId": "a032e886-09e8-49db-a580-173bd5887add",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/dados.xyz123",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Unsorted/dados.xyz123",
      "originalName": "dados.xyz123",
      "finalName": "dados.xyz123",
      "size": 20,
      "hash": null,
      "categoryId": "unknown",
      "confidence": 0.0,
      "source": "fallback",
      "ruleId": null,
      "createdAt": "2026-12-25T17:38:42.726Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "43ece807-9972-4735-b3ef-12d3befee3e2",
      "sessionId": "a032e886-09e8-49db-a580-173bd5887add",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/fatura-eletricidade-março.pdf",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Documentos/Finance/Invoices/fatura-eletricidade-março.pdf",
      "originalName": "fatura-eletricidade-março.pdf",
      "finalName": "fatura-eletricidade-março.pdf",
      "size": 13,
      "hash": null,
      "categoryId": "documents.finance.invoices",
      "confidence": 0.93,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T17:38:42.726Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "838a2119-ea63-4238-8188-ddc74c69f3d2",
      "sessionId": "a032e886-09e8-49db-a580-173bd5887add",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/maquete v2.zip",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Archives/maquete v2.zip",
      "originalName": "maquete v2.zip",
      "finalName": "maquete v2.zip",
      "size": 2900,
      "hash": null,
      "categoryId": "archives",
      "confidence": 0.92,
      "source": "extension",
      "ruleId": null,
      "createdAt": "2026-12-25T17:38:42.726Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "e7602e7a-8965-43f2-9357-0b33cd837379",
      "sessionId": "a032e886-09e8-49db-a580-173bd5887add",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/maquete.zip",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Archives/maquete.zip",
      "originalName": "maquete.zip",
      "finalName": "maquete.zip",
      "size": 3000,
      "hash": null,
      "categoryId": "archives",
      "confidence": 0.92,
      "source": "extension",
      "ruleId": null,
      "createdAt": "2026-12-25T17:38:42.726Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "52e2c34a-c99a-46f0-9ec9-41974cb4ffba",
      "sessionId": "a032e886-09e8-49db-a580-173bd5887add",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/musica.mp3",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Audio/musica.mp3",
      "originalName": "musica.mp3",
      "finalName": "musica.mp3",
      "size": 7,
      "hash": null,
      "categoryId": "audio",
      "confidence": 0.92,
      "source": "extension",
      "ruleId": null,
      "createdAt": "2026-12-25T17:38:42.726Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "3cb76ae8-4324-43f5-9a6b-39a33337d983",
      "sessionId": "a032e886-09e8-49db-a580-173bd5887add",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/notas soltas.txt",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/saida/a/2026/notas soltas.txt",
      "originalName": "notas soltas.txt",
      "finalName": "notas soltas.txt",
      "size": 39,
      "hash": null,
      "categoryId": "documents.university",
      "confidence": 0.9,
      "source": "rule",
      "ruleId": "9c861235-9980-42c3-b30c-665021e3d3b8",
      "createdAt": "2026-12-25T17:38:42.726Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "5f42243f-1abc-48ef-bb8b-c634e9e3c7de",
      "sessionId": "a032e886-09e8-49db-a580-173bd5887add",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/relatorio trimestral.docx",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Documentos/Work/relatorio trimestral.docx",
      "originalName": "relatorio trimestral.docx",
      "finalName": "relatorio trimestral.docx",
      "size": 4,
      "hash": null,
      "categoryId": "documents.work",
      "confidence": 0.78,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T17:38:42.726Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "c51afbbc-9530-48aa-ae14-772c2c7144b1",
      "sessionId": "a032e886-09e8-49db-a580-173bd5887add",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/video ferias.mp4",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Videos/video ferias.mp4",
      "originalName": "video ferias.mp4",
      "finalName": "video ferias.mp4",
      "size": 4,
      "hash": null,
      "categoryId": "videos",
      "confidence": 0.92,
      "source": "extension",
      "ruleId": null,
      "createdAt": "2026-12-25T17:38:42.726Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    }
  ],
  "total": 14
});
check<T.Dashboard>({
  "hasData": true,
  "analyzedFiles": 15,
  "organizedFiles": 14,
  "monitoredLocations": 0,
  "totalLocations": 1,
  "reclaimable": 16,
  "duplicateGroups": 2,
  "oldFiles": 0,
  "oldFilesSize": 0,
  "largeFiles": 0,
  "largeFilesSize": 0,
  "indexedSize": 6019,
  "lastSession": {
    "id": "a032e886-09e8-49db-a580-173bd5887add",
    "kind": "manual",
    "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
    "locationName": "Demo 1",
    "startedAt": "2026-12-25T17:38:42.726Z",
    "finishedAt": "2026-12-25T17:38:42.747Z",
    "state": "completed",
    "analyzed": 16,
    "moved": 14,
    "skipped": 2,
    "errors": 0,
    "durationMs": 20,
    "rulesVersion": "39f7e5ba0dfc",
    "undoable": 14
  },
  "nextRun": null,
  "recentOperations": [
    {
      "id": "04794fdb-b9dc-4f26-b820-e630b45df4d3",
      "sessionId": "a032e886-09e8-49db-a580-173bd5887add",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/IMG_2041.jpg",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Images/Photos/IMG_2041.jpg",
      "originalName": "IMG_2041.jpg",
      "finalName": "IMG_2041.jpg",
      "size": 8,
      "hash": null,
      "categoryId": "images.photos",
      "confidence": 0.84,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T17:38:42.726Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "a83b4020-53ee-41cd-b399-36d4876bdc11",
      "sessionId": "a032e886-09e8-49db-a580-173bd5887add",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Instalador.dmg",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Installers/Instalador.dmg",
      "originalName": "Instalador.dmg",
      "finalName": "Instalador.dmg",
      "size": 4,
      "hash": null,
      "categoryId": "installers",
      "confidence": 0.92,
      "source": "extension",
      "ruleId": null,
      "createdAt": "2026-12-25T17:38:42.726Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "e8407128-1f8e-48c7-bd2e-f48e1dd2bef6",
      "sessionId": "a032e886-09e8-49db-a580-173bd5887add",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Recibo ginásio.txt",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Documentos/Finance/Receipts/Recibo ginásio.txt",
      "originalName": "Recibo ginásio.txt",
      "finalName": "Recibo ginásio.txt",
      "size": 22,
      "hash": null,
      "categoryId": "documents.finance.receipts",
      "confidence": 0.92,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T17:38:42.726Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "234a7820-a068-4d1b-86ba-80268552f480",
      "sessionId": "a032e886-09e8-49db-a580-173bd5887add",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Screenshot 2026-01-10 at 10.00.00.png",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Images/Screenshots/Screenshot 2026-01-10 at 10.00.00.png",
      "originalName": "Screenshot 2026-01-10 at 10.00.00.png",
      "finalName": "Screenshot 2026-01-10 at 10.00.00.png",
      "size": 12,
      "hash": null,
      "categoryId": "images.screenshots",
      "confidence": 0.97,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T17:38:42.726Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "d2223121-a6b3-4a61-95cf-f1b9170d271e",
      "sessionId": "a032e886-09e8-49db-a580-173bd5887add",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/backup-site.zip",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Archives/Backups/backup-site.zip",
      "originalName": "backup-site.zip",
      "finalName": "backup-site.zip",
      "size": 8,
      "hash": null,
      "categoryId": "archives.backups",
      "confidence": 0.88,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T17:38:42.726Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "09dd56dc-a294-44d7-907a-80fc0d325256",
      "sessionId": "a032e886-09e8-49db-a580-173bd5887add",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/copia.jpg",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Images/copia.jpg",
      "originalName": "copia.jpg",
      "finalName": "copia.jpg",
      "size": 8,
      "hash": null,
      "categoryId": "images",
      "confidence": 0.7,
      "source": "extension",
      "ruleId": null,
      "createdAt": "2026-12-25T17:38:42.726Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "ba66922d-6d83-4d28-8a88-c9e293379a09",
      "sessionId": "a032e886-09e8-49db-a580-173bd5887add",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/dados.xyz123",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Unsorted/dados.xyz123",
      "originalName": "dados.xyz123",
      "finalName": "dados.xyz123",
      "size": 20,
      "hash": null,
      "categoryId": "unknown",
      "confidence": 0.0,
      "source": "fallback",
      "ruleId": null,
      "createdAt": "2026-12-25T17:38:42.726Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "43ece807-9972-4735-b3ef-12d3befee3e2",
      "sessionId": "a032e886-09e8-49db-a580-173bd5887add",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/fatura-eletricidade-março.pdf",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Documentos/Finance/Invoices/fatura-eletricidade-março.pdf",
      "originalName": "fatura-eletricidade-março.pdf",
      "finalName": "fatura-eletricidade-março.pdf",
      "size": 13,
      "hash": null,
      "categoryId": "documents.finance.invoices",
      "confidence": 0.93,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T17:38:42.726Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    }
  ],
  "recoveryPending": 0,
  "byCategory": [
    {
      "categoryId": "archives",
      "size": 5900,
      "count": 2
    },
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
      "extension": "zip",
      "size": 5908,
      "count": 3
    },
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
      "moved": 14,
      "local": 14,
      "ai": 0
    }
  ],
  "volumes": [
    {
      "mountPoint": "/",
      "total": 494384795648,
      "available": 297899798528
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
      "available": 297899782144
    }
  ],
  "indexedSize": 6019,
  "indexedAllocated": 61440,
  "indexedFiles": 15,
  "byCategory": [
    {
      "categoryId": "archives",
      "size": 5900,
      "count": 2
    },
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
      "extension": "zip",
      "size": 5908,
      "count": 3
    },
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
      "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
      "size": 6019,
      "count": 15
    }
  ],
  "lastIndexedAt": "2026-12-25T17:38:26.640Z"
});
check<T.StorageNode[]>([
  {
    "name": "Demo 1",
    "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1",
    "size": 6019,
    "allocated": 61440,
    "fileCount": 15,
    "isDir": true
  }
]);
check<T.SearchHit[]>([
  {
    "file": {
      "accessedAt": "2026-12-25T17:38:26.576Z",
      "allocated": 4096,
      "categoryId": "documents.finance.invoices",
      "createdAt": "2026-11-15T17:38:26.576Z",
      "extension": "pdf",
      "id": 5,
      "kind": "file",
      "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
      "modifiedAt": "2026-11-15T17:38:26.576Z",
      "name": "fatura-eletricidade-março.pdf",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Documentos/Finance/Invoices/fatura-eletricidade-março.pdf",
      "protected": false,
      "protectedReason": null,
      "size": 13
    },
    "score": 0.92,
    "type": "file"
  },
  {
    "id": "43ece807-9972-4735-b3ef-12d3befee3e2",
    "route": "/history",
    "score": 0.4,
    "subtitle": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1/Documentos/Finance/Invoices/fatura-eletricidade-março.pdf",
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
    "extension": "zip",
    "mime": "application/zip",
    "categoryId": "archives",
    "defaultCategoryId": "archives",
    "overridden": false,
    "ignored": false,
    "protected": false,
    "localContent": true,
    "aiAllowed": true,
    "fileCount": 3,
    "totalSize": 5908,
    "ruleCount": 0
  },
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
  }
]);
check<T.Report>({
  "id": "e32e3436-d314-4f0d-ab0b-80635f4d249e",
  "from": "2000-01-01T00:00:00.000Z",
  "to": "2100-01-01T00:00:00.000Z",
  "createdAt": "2026-12-25T17:38:42.780Z",
  "sessionIds": [
    "a032e886-09e8-49db-a580-173bd5887add"
  ],
  "locations": [
    "Demo 1"
  ],
  "analyzed": 16,
  "moved": 14,
  "skipped": 2,
  "errors": 0,
  "conflicts": 0,
  "categories": [
    {
      "categoryId": "archives",
      "count": 2
    },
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
  "durationMs": 20,
  "sessions": [
    {
      "id": "a032e886-09e8-49db-a580-173bd5887add",
      "kind": "manual",
      "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
      "locationName": "Demo 1",
      "startedAt": "2026-12-25T17:38:42.726Z",
      "finishedAt": "2026-12-25T17:38:42.747Z",
      "state": "completed",
      "analyzed": 16,
      "moved": 14,
      "skipped": 2,
      "errors": 0,
      "durationMs": 20,
      "rulesVersion": "39f7e5ba0dfc",
      "undoable": 14
    }
  ]
});
check<T.UndoOutcome>({
  "reverted": 14,
  "skipped": [],
  "sessionId": "1101b8c3-aee1-4c24-9149-1b4c6802c3a1"
});
check<T.UndoOutcome>({
  "reverted": 14,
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
  "sessionId": "1101b8c3-aee1-4c24-9149-1b4c6802c3a1"
});
check<T.Page<T.Notification> & { unread: number }>({
  "items": [
    {
      "count": 1,
      "createdAt": "2026-12-25T17:38:42.747Z",
      "id": "72ea9f8c-dc30-4aaf-9c22-3a55dffedb6a",
      "kind": "organize_done",
      "locationId": "e787832a-f436-4982-b751-5e5d26a1cb70",
      "params": {
        "errors": "0",
        "location": "Demo 1",
        "moved": "14",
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
  "id": "20261225T173842796-manual",
  "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/backups/20261225T173842796-manual.db",
  "createdAt": "2026-12-25T17:38:42.797Z",
  "size": 339968,
  "valid": true,
  "schemaVersion": 3,
  "automatic": false,
  "otherMac": false
});
check<T.ImportPreview>({
  "token": "9698554e-d749-470f-b113-75552bc905d2",
  "formatVersion": 1,
  "rules": 1,
  "categories": 0,
  "profiles": 0,
  "locations": 1,
  "hasSettings": true,
  "newLocations": [],
  "keptLocations": [
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/sandbox/Demo 1"
  ],
  "newDestinations": [],
  "warnings": []
});
check<T.Diagnostics>({
  "version": "0",
  "os": "macOS 26.5.2",
  "arch": "aarch64",
  "dbPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmp1LofwL/d/flowdesk-dev.db",
  "dbSize": 4096,
  "dbOk": true,
  "schemaVersion": 3,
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
      "id": "e787832a-f436-4982-b751-5e5d26a1cb70",
      "name": "Demo 1",
      "status": "ok",
      "detail": null
    }
  ],
  "runningTasks": 0,
  "recentErrors": [
    {
      "timestamp": "2026-12-25T17:38:42.826Z",
      "level": "ERROR",
      "target": "t",
      "message": "m"
    }
  ],
  "diskAvailable": 297898274816,
  "lastBackupAt": "2026-12-25T17:38:42.797Z",
  "onBattery": true
});
check<T.RecoveryItem[]>([]);
