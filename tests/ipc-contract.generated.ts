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
    "id": "be12240a-316b-41cd-ade0-10c93afa86da",
    "name": "r",
    "description": "",
    "enabled": true,
    "priority": 1,
    "locationIds": [
      "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde"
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
        "destinationId": "9259ac02-1581-464d-9d7e-ce90cb569f35",
        "subfolder": "a"
      },
      {
        "type": "groupByDate",
        "by": "year"
      }
    ],
    "createdAt": "2026-12-25T12:35:26.115Z",
    "lastRunAt": null,
    "affectedCount": 0
  }
]);
check<T.RuleConflict[]>([]);
check<T.AuthorizedDestination[]>([
  {
    "id": "9259ac02-1581-464d-9d7e-ce90cb569f35",
    "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/saida",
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
  "id": "275f2fc3-3569-41a5-b991-07d7d999811f",
  "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
  "createdAt": "2026-12-25T12:35:26.171Z",
  "items": [
    {
      "id": 1,
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/projeto-demo",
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
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/transferencia.pdf.crdownload",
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
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/IMG_2041.jpg",
      "name": "IMG_2041.jpg",
      "size": 8,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Images/Photos/IMG_2041.jpg",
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
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Instalador.dmg",
      "name": "Instalador.dmg",
      "size": 4,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Installers/Instalador.dmg",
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
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Recibo ginásio.txt",
      "name": "Recibo ginásio.txt",
      "size": 22,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Documentos/Finance/Receipts/Recibo ginásio.txt",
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
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Screenshot 2026-01-10 at 10.00.00.png",
      "name": "Screenshot 2026-01-10 at 10.00.00.png",
      "size": 12,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Images/Screenshots/Screenshot 2026-01-10 at 10.00.00.png",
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
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/backup-site.zip",
      "name": "backup-site.zip",
      "size": 8,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Archives/Backups/backup-site.zip",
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
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/copia.jpg",
      "name": "copia.jpg",
      "size": 8,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Images/copia.jpg",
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
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/dados.xyz123",
      "name": "dados.xyz123",
      "size": 20,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Unsorted/dados.xyz123",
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
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/fatura-eletricidade-março.pdf",
      "name": "fatura-eletricidade-março.pdf",
      "size": 13,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Documentos/Finance/Invoices/fatura-eletricidade-março.pdf",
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
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/musica.mp3",
      "name": "musica.mp3",
      "size": 7,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Audio/musica.mp3",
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
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/notas soltas.txt",
      "name": "notas soltas.txt",
      "size": 39,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/saida/a/2026/notas soltas.txt",
      "categoryId": "documents.university",
      "confidence": 0.9,
      "source": "rule",
      "reason": {
        "code": "rule_match",
        "params": {
          "rule": "r"
        }
      },
      "ruleId": "be12240a-316b-41cd-ade0-10c93afa86da",
      "renamed": false,
      "lowConfidence": false,
      "unknown": false
    },
    {
      "id": 13,
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/relatorio trimestral.docx",
      "name": "relatorio trimestral.docx",
      "size": 4,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Documentos/Work/relatorio trimestral.docx",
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
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/video ferias.mp4",
      "name": "video ferias.mp4",
      "size": 4,
      "status": "move",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Videos/video ferias.mp4",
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
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Archives",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Archives/Backups",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Audio",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Documentos/Finance",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Documentos/Finance/Invoices",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Documentos/Finance/Receipts",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Documentos/Work",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Images",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Images/Photos",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Images/Screenshots",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Installers",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Unsorted",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Videos",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/saida/a",
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/saida/a/2026"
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
  "id": "cf96f0c5-795e-4965-9327-fe993e27a573",
  "kind": "simulate",
  "state": "completed",
  "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
  "stage": "done",
  "processed": 11,
  "total": 12,
  "startedAt": "2026-12-25T12:35:26.132Z",
  "finishedAt": "2026-12-25T12:35:26.171Z",
  "elapsedMs": 39,
  "etaMs": null,
  "errorCount": 0,
  "error": null,
  "canPause": true,
  "canCancel": true,
  "resultId": "275f2fc3-3569-41a5-b991-07d7d999811f"
});
check<T.DuplicateSummary>({
  "groups": 2,
  "files": 5,
  "reclaimable": 16,
  "lastRunAt": "2026-12-25T12:35:26.178Z",
  "skippedLarge": 0
});
check<T.Page<T.DuplicateGroup>>({
  "items": [
    {
      "id": "8df82d8e-f88c-4719-a918-e9c91e0e5e98",
      "size": 4,
      "hash": "811717648744df4f18656c5f4a833b7b09a90be78205a0e0eeff8b9dbb0202fe",
      "reclaimable": 8,
      "entries": [
        {
          "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Instalador.dmg",
          "name": "Instalador.dmg",
          "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
          "createdAt": "2026-11-15T12:35:26.089Z",
          "modifiedAt": "2026-11-15T12:35:26.089Z",
          "hardLink": false
        },
        {
          "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/relatorio trimestral.docx",
          "name": "relatorio trimestral.docx",
          "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
          "createdAt": "2026-11-15T12:35:26.089Z",
          "modifiedAt": "2026-11-15T12:35:26.089Z",
          "hardLink": false
        },
        {
          "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/video ferias.mp4",
          "name": "video ferias.mp4",
          "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
          "createdAt": "2026-11-15T12:35:26.089Z",
          "modifiedAt": "2026-11-15T12:35:26.089Z",
          "hardLink": false
        }
      ]
    },
    {
      "id": "97bbd268-a469-44b5-a83e-d1a11870fda4",
      "size": 8,
      "hash": "cc3ea5208643343e51c6177224823d8607d2f7debf4774b36e55f342b988d0d9",
      "reclaimable": 8,
      "entries": [
        {
          "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/IMG_2041.jpg",
          "name": "IMG_2041.jpg",
          "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
          "createdAt": "2026-11-15T12:35:26.089Z",
          "modifiedAt": "2026-11-15T12:35:26.089Z",
          "hardLink": false
        },
        {
          "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/copia.jpg",
          "name": "copia.jpg",
          "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
          "createdAt": "2026-11-15T12:35:26.089Z",
          "modifiedAt": "2026-11-15T12:35:26.089Z",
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
  "lastRunAt": "2026-12-25T12:35:26.190Z"
});
check<T.Page<T.SimilarGroup>>({
  "items": [
    {
      "id": "1df20a16-af51-4077-a730-34ccefd3baae",
      "kind": "name",
      "score": null,
      "entries": [
        {
          "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/maquete.zip",
          "name": "maquete.zip",
          "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
          "size": 3000,
          "modifiedAt": "2026-12-25T12:35:26.179Z",
          "score": null
        },
        {
          "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/maquete v2.zip",
          "name": "maquete v2.zip",
          "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
          "size": 2900,
          "modifiedAt": "2026-12-25T12:35:26.180Z",
          "score": null
        }
      ]
    }
  ],
  "total": 1
});
check<T.SpaceOverview | null>({
  "scanId": "44fa1204-3ad6-439d-a690-ae83f9c6fba9",
  "rootPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1",
  "scannedAt": "2026-12-25T12:35:26.192Z",
  "size": 65536,
  "files": 17,
  "folders": 4,
  "unreadable": 0,
  "volume": {
    "mountPoint": "/",
    "total": 494384795648,
    "available": 302498525184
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
      "extension": "xyz123",
      "group": "other",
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
      "extension": "mp4",
      "group": "videos",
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
      "extension": "json",
      "group": "projects",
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
      "extension": "docx",
      "group": "documents",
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
  "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1",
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
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1",
      "kind": "rest",
      "size": 61440,
      "files": 15,
      "modifiedAt": null,
      "blocked": "rest"
    },
    {
      "id": 2,
      "name": "projeto-demo",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/projeto-demo",
      "kind": "folder",
      "size": 4096,
      "files": 2,
      "modifiedAt": "2026-12-25T12:35:26.089Z",
      "blocked": "flowdesk"
    },
    {
      "id": 1,
      "name": "Documentos",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Documentos",
      "kind": "folder",
      "size": 0,
      "files": 0,
      "modifiedAt": "2026-12-25T12:35:26.091Z",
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
  "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/backups",
  "custom": false,
  "available": true
});
check<T.Page<T.FileEntry>>({
  "items": [
    {
      "id": 16,
      "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/maquete.zip",
      "name": "maquete.zip",
      "extension": "zip",
      "kind": "file",
      "size": 3000,
      "allocated": 4096,
      "createdAt": "2026-12-25T12:35:26.179Z",
      "modifiedAt": "2026-12-25T12:35:26.179Z",
      "accessedAt": "2026-12-25T12:35:26.179Z",
      "categoryId": "archives",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 15,
      "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/maquete v2.zip",
      "name": "maquete v2.zip",
      "extension": "zip",
      "kind": "file",
      "size": 2900,
      "allocated": 4096,
      "createdAt": "2026-12-25T12:35:26.180Z",
      "modifiedAt": "2026-12-25T12:35:26.180Z",
      "accessedAt": "2026-12-25T12:35:26.180Z",
      "categoryId": "archives",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 6,
      "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/notas soltas.txt",
      "name": "notas soltas.txt",
      "extension": "txt",
      "kind": "file",
      "size": 39,
      "allocated": 4096,
      "createdAt": "2026-11-15T12:35:26.089Z",
      "modifiedAt": "2026-11-15T12:35:26.089Z",
      "accessedAt": "2026-12-25T12:35:26.090Z",
      "categoryId": "documents",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 4,
      "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Recibo ginásio.txt",
      "name": "Recibo ginásio.txt",
      "extension": "txt",
      "kind": "file",
      "size": 22,
      "allocated": 4096,
      "createdAt": "2026-11-15T12:35:26.089Z",
      "modifiedAt": "2026-11-15T12:35:26.089Z",
      "accessedAt": "2026-12-25T12:35:26.089Z",
      "categoryId": "documents.finance.receipts",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 10,
      "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/dados.xyz123",
      "name": "dados.xyz123",
      "extension": "xyz123",
      "kind": "file",
      "size": 20,
      "allocated": 4096,
      "createdAt": "2026-11-15T12:35:26.089Z",
      "modifiedAt": "2026-11-15T12:35:26.089Z",
      "accessedAt": "2026-12-25T12:35:26.090Z",
      "categoryId": "unknown",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 5,
      "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/fatura-eletricidade-março.pdf",
      "name": "fatura-eletricidade-março.pdf",
      "extension": "pdf",
      "kind": "file",
      "size": 13,
      "allocated": 4096,
      "createdAt": "2026-11-15T12:35:26.089Z",
      "modifiedAt": "2026-11-15T12:35:26.089Z",
      "accessedAt": "2026-12-25T12:35:26.089Z",
      "categoryId": "documents.finance.invoices",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 9,
      "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Screenshot 2026-01-10 at 10.00.00.png",
      "name": "Screenshot 2026-01-10 at 10.00.00.png",
      "extension": "png",
      "kind": "file",
      "size": 12,
      "allocated": 4096,
      "createdAt": "2026-11-15T12:35:26.089Z",
      "modifiedAt": "2026-11-15T12:35:26.089Z",
      "accessedAt": "2026-12-25T12:35:26.089Z",
      "categoryId": "images.screenshots",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 1,
      "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/backup-site.zip",
      "name": "backup-site.zip",
      "extension": "zip",
      "kind": "file",
      "size": 8,
      "allocated": 4096,
      "createdAt": "2026-11-15T12:35:26.089Z",
      "modifiedAt": "2026-11-15T12:35:26.089Z",
      "accessedAt": "2026-12-25T12:35:26.090Z",
      "categoryId": "archives.backups",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 11,
      "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/IMG_2041.jpg",
      "name": "IMG_2041.jpg",
      "extension": "jpg",
      "kind": "file",
      "size": 8,
      "allocated": 4096,
      "createdAt": "2026-11-15T12:35:26.089Z",
      "modifiedAt": "2026-11-15T12:35:26.089Z",
      "accessedAt": "2026-12-25T12:35:26.089Z",
      "categoryId": "images.photos",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 12,
      "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/copia.jpg",
      "name": "copia.jpg",
      "extension": "jpg",
      "kind": "file",
      "size": 8,
      "allocated": 4096,
      "createdAt": "2026-11-15T12:35:26.089Z",
      "modifiedAt": "2026-11-15T12:35:26.089Z",
      "accessedAt": "2026-12-25T12:35:26.089Z",
      "categoryId": "images",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 3,
      "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/transferencia.pdf.crdownload",
      "name": "transferencia.pdf.crdownload",
      "extension": "crdownload",
      "kind": "file",
      "size": 7,
      "allocated": 4096,
      "createdAt": "2026-11-15T12:35:26.089Z",
      "modifiedAt": "2026-11-15T12:35:26.089Z",
      "accessedAt": "2026-12-25T12:35:26.091Z",
      "categoryId": "unknown",
      "protected": true,
      "protectedReason": "incomplete_download"
    },
    {
      "id": 14,
      "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/musica.mp3",
      "name": "musica.mp3",
      "extension": "mp3",
      "kind": "file",
      "size": 7,
      "allocated": 4096,
      "createdAt": "2026-11-15T12:35:26.089Z",
      "modifiedAt": "2026-11-15T12:35:26.089Z",
      "accessedAt": "2026-12-25T12:35:26.090Z",
      "categoryId": "audio",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 2,
      "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/video ferias.mp4",
      "name": "video ferias.mp4",
      "extension": "mp4",
      "kind": "file",
      "size": 4,
      "allocated": 4096,
      "createdAt": "2026-11-15T12:35:26.089Z",
      "modifiedAt": "2026-11-15T12:35:26.089Z",
      "accessedAt": "2026-12-25T12:35:26.090Z",
      "categoryId": "videos",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 7,
      "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Instalador.dmg",
      "name": "Instalador.dmg",
      "extension": "dmg",
      "kind": "file",
      "size": 4,
      "allocated": 4096,
      "createdAt": "2026-11-15T12:35:26.089Z",
      "modifiedAt": "2026-11-15T12:35:26.089Z",
      "accessedAt": "2026-12-25T12:35:26.090Z",
      "categoryId": "installers",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 13,
      "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/relatorio trimestral.docx",
      "name": "relatorio trimestral.docx",
      "extension": "docx",
      "kind": "file",
      "size": 4,
      "allocated": 4096,
      "createdAt": "2026-11-15T12:35:26.089Z",
      "modifiedAt": "2026-11-15T12:35:26.089Z",
      "accessedAt": "2026-12-25T12:35:26.090Z",
      "categoryId": "documents.work",
      "protected": false,
      "protectedReason": null
    },
    {
      "id": 8,
      "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/projeto-demo",
      "name": "projeto-demo",
      "extension": "",
      "kind": "project",
      "size": 2,
      "allocated": 4096,
      "createdAt": "2026-12-25T12:35:26.089Z",
      "modifiedAt": "2026-12-25T12:35:26.089Z",
      "accessedAt": "2026-12-25T12:35:26.174Z",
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
  "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/notas soltas.txt",
  "size": 39,
  "mime": "text/plain",
  "createdAt": "2026-11-15T12:35:26.089Z",
  "modifiedAt": "2026-11-15T12:35:26.089Z",
  "text": "unidade curricular docente bibliografia",
  "truncated": false,
  "dataUrl": null,
  "metadata": {}
});
check<T.Preview>({
  "kind": "none",
  "name": "backup-site.zip",
  "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/backup-site.zip",
  "size": 8,
  "mime": "application/zip",
  "createdAt": "2026-11-15T12:35:26.089Z",
  "modifiedAt": "2026-11-15T12:35:26.089Z",
  "text": null,
  "truncated": false,
  "dataUrl": null,
  "metadata": {}
});
check<T.Preview>({
  "kind": "none",
  "name": "dados.xyz123",
  "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/dados.xyz123",
  "size": 20,
  "mime": null,
  "createdAt": "2026-11-15T12:35:26.089Z",
  "modifiedAt": "2026-11-15T12:35:26.089Z",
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
    "id": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
    "name": "Demo 1",
    "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1",
    "icon": "folder",
    "kind": "custom",
    "enabled": true,
    "favorite": false,
    "status": "ok",
    "statusDetail": null,
    "fileCount": 16,
    "totalSize": 6058,
    "lastScanAt": "2026-12-25T12:35:26.184Z",
    "lastOrganizedAt": "2026-12-25T12:35:42.314Z",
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
      "id": "4dd2c9be-b941-4e2c-8f5a-65ba0f2110f4",
      "kind": "manual",
      "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
      "locationName": "Demo 1",
      "startedAt": "2026-12-25T12:35:42.290Z",
      "finishedAt": "2026-12-25T12:35:42.314Z",
      "state": "completed",
      "analyzed": 16,
      "moved": 14,
      "skipped": 2,
      "errors": 0,
      "durationMs": 24,
      "rulesVersion": "c5b274e525ec",
      "undoable": 14
    }
  ],
  "total": 1
});
check<T.Page<T.Operation>>({
  "items": [
    {
      "id": "fedbedd7-d449-4616-9032-4a8869c36e77",
      "sessionId": "4dd2c9be-b941-4e2c-8f5a-65ba0f2110f4",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/IMG_2041.jpg",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Images/Photos/IMG_2041.jpg",
      "originalName": "IMG_2041.jpg",
      "finalName": "IMG_2041.jpg",
      "size": 8,
      "hash": null,
      "categoryId": "images.photos",
      "confidence": 0.84,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T12:35:42.290Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "06dc7b44-4289-4698-a13a-597eec17b444",
      "sessionId": "4dd2c9be-b941-4e2c-8f5a-65ba0f2110f4",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Instalador.dmg",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Installers/Instalador.dmg",
      "originalName": "Instalador.dmg",
      "finalName": "Instalador.dmg",
      "size": 4,
      "hash": null,
      "categoryId": "installers",
      "confidence": 0.92,
      "source": "extension",
      "ruleId": null,
      "createdAt": "2026-12-25T12:35:42.290Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "4a6d6610-0652-42f2-8363-47d251e1756e",
      "sessionId": "4dd2c9be-b941-4e2c-8f5a-65ba0f2110f4",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Recibo ginásio.txt",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Documentos/Finance/Receipts/Recibo ginásio.txt",
      "originalName": "Recibo ginásio.txt",
      "finalName": "Recibo ginásio.txt",
      "size": 22,
      "hash": null,
      "categoryId": "documents.finance.receipts",
      "confidence": 0.92,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T12:35:42.290Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "25e2113c-071e-4391-9c9f-6bc187ec5041",
      "sessionId": "4dd2c9be-b941-4e2c-8f5a-65ba0f2110f4",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Screenshot 2026-01-10 at 10.00.00.png",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Images/Screenshots/Screenshot 2026-01-10 at 10.00.00.png",
      "originalName": "Screenshot 2026-01-10 at 10.00.00.png",
      "finalName": "Screenshot 2026-01-10 at 10.00.00.png",
      "size": 12,
      "hash": null,
      "categoryId": "images.screenshots",
      "confidence": 0.97,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T12:35:42.290Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "bd65a36f-df39-4a8c-b3ab-85cce169fbab",
      "sessionId": "4dd2c9be-b941-4e2c-8f5a-65ba0f2110f4",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/backup-site.zip",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Archives/Backups/backup-site.zip",
      "originalName": "backup-site.zip",
      "finalName": "backup-site.zip",
      "size": 8,
      "hash": null,
      "categoryId": "archives.backups",
      "confidence": 0.88,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T12:35:42.290Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "0047fff9-4631-426e-aaac-68a718d9ad6c",
      "sessionId": "4dd2c9be-b941-4e2c-8f5a-65ba0f2110f4",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/copia.jpg",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Images/copia.jpg",
      "originalName": "copia.jpg",
      "finalName": "copia.jpg",
      "size": 8,
      "hash": null,
      "categoryId": "images",
      "confidence": 0.7,
      "source": "extension",
      "ruleId": null,
      "createdAt": "2026-12-25T12:35:42.290Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "bb10a282-09a1-4815-956f-a017265cb861",
      "sessionId": "4dd2c9be-b941-4e2c-8f5a-65ba0f2110f4",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/dados.xyz123",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Unsorted/dados.xyz123",
      "originalName": "dados.xyz123",
      "finalName": "dados.xyz123",
      "size": 20,
      "hash": null,
      "categoryId": "unknown",
      "confidence": 0.0,
      "source": "fallback",
      "ruleId": null,
      "createdAt": "2026-12-25T12:35:42.290Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "abc74da9-3c61-47b2-a382-2b3b51e23aba",
      "sessionId": "4dd2c9be-b941-4e2c-8f5a-65ba0f2110f4",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/fatura-eletricidade-março.pdf",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Documentos/Finance/Invoices/fatura-eletricidade-março.pdf",
      "originalName": "fatura-eletricidade-março.pdf",
      "finalName": "fatura-eletricidade-março.pdf",
      "size": 13,
      "hash": null,
      "categoryId": "documents.finance.invoices",
      "confidence": 0.93,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T12:35:42.290Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "2e1ed7f6-a817-44e3-8c62-f4c7868faecb",
      "sessionId": "4dd2c9be-b941-4e2c-8f5a-65ba0f2110f4",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/maquete v2.zip",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Archives/maquete v2.zip",
      "originalName": "maquete v2.zip",
      "finalName": "maquete v2.zip",
      "size": 2900,
      "hash": null,
      "categoryId": "archives",
      "confidence": 0.92,
      "source": "extension",
      "ruleId": null,
      "createdAt": "2026-12-25T12:35:42.290Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "b39f898f-37ce-4202-ae4d-8bc4d7f8f6a3",
      "sessionId": "4dd2c9be-b941-4e2c-8f5a-65ba0f2110f4",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/maquete.zip",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Archives/maquete.zip",
      "originalName": "maquete.zip",
      "finalName": "maquete.zip",
      "size": 3000,
      "hash": null,
      "categoryId": "archives",
      "confidence": 0.92,
      "source": "extension",
      "ruleId": null,
      "createdAt": "2026-12-25T12:35:42.290Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "9b8665a9-c987-4de2-a589-52a9653fa397",
      "sessionId": "4dd2c9be-b941-4e2c-8f5a-65ba0f2110f4",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/musica.mp3",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Audio/musica.mp3",
      "originalName": "musica.mp3",
      "finalName": "musica.mp3",
      "size": 7,
      "hash": null,
      "categoryId": "audio",
      "confidence": 0.92,
      "source": "extension",
      "ruleId": null,
      "createdAt": "2026-12-25T12:35:42.290Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "cfd6c2b9-e6f0-4ebb-8870-c8de4b571a45",
      "sessionId": "4dd2c9be-b941-4e2c-8f5a-65ba0f2110f4",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/notas soltas.txt",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/saida/a/2026/notas soltas.txt",
      "originalName": "notas soltas.txt",
      "finalName": "notas soltas.txt",
      "size": 39,
      "hash": null,
      "categoryId": "documents.university",
      "confidence": 0.9,
      "source": "rule",
      "ruleId": "be12240a-316b-41cd-ade0-10c93afa86da",
      "createdAt": "2026-12-25T12:35:42.290Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "c6be2c3d-1775-49ee-bd85-6508c0b29506",
      "sessionId": "4dd2c9be-b941-4e2c-8f5a-65ba0f2110f4",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/relatorio trimestral.docx",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Documentos/Work/relatorio trimestral.docx",
      "originalName": "relatorio trimestral.docx",
      "finalName": "relatorio trimestral.docx",
      "size": 4,
      "hash": null,
      "categoryId": "documents.work",
      "confidence": 0.78,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T12:35:42.290Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "182f3aa7-800c-44fe-95f1-81654546bc6c",
      "sessionId": "4dd2c9be-b941-4e2c-8f5a-65ba0f2110f4",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/video ferias.mp4",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Videos/video ferias.mp4",
      "originalName": "video ferias.mp4",
      "finalName": "video ferias.mp4",
      "size": 4,
      "hash": null,
      "categoryId": "videos",
      "confidence": 0.92,
      "source": "extension",
      "ruleId": null,
      "createdAt": "2026-12-25T12:35:42.290Z",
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
    "id": "4dd2c9be-b941-4e2c-8f5a-65ba0f2110f4",
    "kind": "manual",
    "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
    "locationName": "Demo 1",
    "startedAt": "2026-12-25T12:35:42.290Z",
    "finishedAt": "2026-12-25T12:35:42.314Z",
    "state": "completed",
    "analyzed": 16,
    "moved": 14,
    "skipped": 2,
    "errors": 0,
    "durationMs": 24,
    "rulesVersion": "c5b274e525ec",
    "undoable": 14
  },
  "nextRun": null,
  "recentOperations": [
    {
      "id": "fedbedd7-d449-4616-9032-4a8869c36e77",
      "sessionId": "4dd2c9be-b941-4e2c-8f5a-65ba0f2110f4",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/IMG_2041.jpg",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Images/Photos/IMG_2041.jpg",
      "originalName": "IMG_2041.jpg",
      "finalName": "IMG_2041.jpg",
      "size": 8,
      "hash": null,
      "categoryId": "images.photos",
      "confidence": 0.84,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T12:35:42.290Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "06dc7b44-4289-4698-a13a-597eec17b444",
      "sessionId": "4dd2c9be-b941-4e2c-8f5a-65ba0f2110f4",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Instalador.dmg",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Installers/Instalador.dmg",
      "originalName": "Instalador.dmg",
      "finalName": "Instalador.dmg",
      "size": 4,
      "hash": null,
      "categoryId": "installers",
      "confidence": 0.92,
      "source": "extension",
      "ruleId": null,
      "createdAt": "2026-12-25T12:35:42.290Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "4a6d6610-0652-42f2-8363-47d251e1756e",
      "sessionId": "4dd2c9be-b941-4e2c-8f5a-65ba0f2110f4",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Recibo ginásio.txt",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Documentos/Finance/Receipts/Recibo ginásio.txt",
      "originalName": "Recibo ginásio.txt",
      "finalName": "Recibo ginásio.txt",
      "size": 22,
      "hash": null,
      "categoryId": "documents.finance.receipts",
      "confidence": 0.92,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T12:35:42.290Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "25e2113c-071e-4391-9c9f-6bc187ec5041",
      "sessionId": "4dd2c9be-b941-4e2c-8f5a-65ba0f2110f4",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Screenshot 2026-01-10 at 10.00.00.png",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Images/Screenshots/Screenshot 2026-01-10 at 10.00.00.png",
      "originalName": "Screenshot 2026-01-10 at 10.00.00.png",
      "finalName": "Screenshot 2026-01-10 at 10.00.00.png",
      "size": 12,
      "hash": null,
      "categoryId": "images.screenshots",
      "confidence": 0.97,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T12:35:42.290Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "bd65a36f-df39-4a8c-b3ab-85cce169fbab",
      "sessionId": "4dd2c9be-b941-4e2c-8f5a-65ba0f2110f4",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/backup-site.zip",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Archives/Backups/backup-site.zip",
      "originalName": "backup-site.zip",
      "finalName": "backup-site.zip",
      "size": 8,
      "hash": null,
      "categoryId": "archives.backups",
      "confidence": 0.88,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T12:35:42.290Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "0047fff9-4631-426e-aaac-68a718d9ad6c",
      "sessionId": "4dd2c9be-b941-4e2c-8f5a-65ba0f2110f4",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/copia.jpg",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Images/copia.jpg",
      "originalName": "copia.jpg",
      "finalName": "copia.jpg",
      "size": 8,
      "hash": null,
      "categoryId": "images",
      "confidence": 0.7,
      "source": "extension",
      "ruleId": null,
      "createdAt": "2026-12-25T12:35:42.290Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "bb10a282-09a1-4815-956f-a017265cb861",
      "sessionId": "4dd2c9be-b941-4e2c-8f5a-65ba0f2110f4",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/dados.xyz123",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Unsorted/dados.xyz123",
      "originalName": "dados.xyz123",
      "finalName": "dados.xyz123",
      "size": 20,
      "hash": null,
      "categoryId": "unknown",
      "confidence": 0.0,
      "source": "fallback",
      "ruleId": null,
      "createdAt": "2026-12-25T12:35:42.290Z",
      "state": "completed",
      "error": null,
      "revertsOpId": null
    },
    {
      "id": "abc74da9-3c61-47b2-a382-2b3b51e23aba",
      "sessionId": "4dd2c9be-b941-4e2c-8f5a-65ba0f2110f4",
      "sourcePath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/fatura-eletricidade-março.pdf",
      "destPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Documentos/Finance/Invoices/fatura-eletricidade-março.pdf",
      "originalName": "fatura-eletricidade-março.pdf",
      "finalName": "fatura-eletricidade-março.pdf",
      "size": 13,
      "hash": null,
      "categoryId": "documents.finance.invoices",
      "confidence": 0.93,
      "source": "name",
      "ruleId": null,
      "createdAt": "2026-12-25T12:35:42.290Z",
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
      "available": 302494900224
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
      "available": 302494892032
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
      "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
      "size": 6019,
      "count": 15
    }
  ],
  "lastIndexedAt": "2026-12-25T12:35:26.184Z"
});
check<T.StorageNode[]>([
  {
    "name": "Demo 1",
    "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1",
    "size": 6019,
    "allocated": 61440,
    "fileCount": 15,
    "isDir": true
  }
]);
check<T.SearchHit[]>([
  {
    "file": {
      "accessedAt": "2026-12-25T12:35:26.089Z",
      "allocated": 4096,
      "categoryId": "documents.finance.invoices",
      "createdAt": "2026-11-15T12:35:26.089Z",
      "extension": "pdf",
      "id": 5,
      "kind": "file",
      "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
      "modifiedAt": "2026-11-15T12:35:26.089Z",
      "name": "fatura-eletricidade-março.pdf",
      "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Documentos/Finance/Invoices/fatura-eletricidade-março.pdf",
      "protected": false,
      "protectedReason": null,
      "size": 13
    },
    "score": 0.92,
    "type": "file"
  },
  {
    "id": "abc74da9-3c61-47b2-a382-2b3b51e23aba",
    "route": "/history",
    "score": 0.4,
    "subtitle": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1/Documentos/Finance/Invoices/fatura-eletricidade-março.pdf",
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
  "id": "5eedbbac-38bf-474a-b3e8-dc40fdf3ac26",
  "from": "2000-01-01T00:00:00.000Z",
  "to": "2100-01-01T00:00:00.000Z",
  "createdAt": "2026-12-25T12:35:42.347Z",
  "sessionIds": [
    "4dd2c9be-b941-4e2c-8f5a-65ba0f2110f4"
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
  "durationMs": 24,
  "sessions": [
    {
      "id": "4dd2c9be-b941-4e2c-8f5a-65ba0f2110f4",
      "kind": "manual",
      "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
      "locationName": "Demo 1",
      "startedAt": "2026-12-25T12:35:42.290Z",
      "finishedAt": "2026-12-25T12:35:42.314Z",
      "state": "completed",
      "analyzed": 16,
      "moved": 14,
      "skipped": 2,
      "errors": 0,
      "durationMs": 24,
      "rulesVersion": "c5b274e525ec",
      "undoable": 14
    }
  ]
});
check<T.UndoOutcome>({
  "reverted": 14,
  "skipped": [],
  "sessionId": "358511fe-c199-4179-b6c2-9e74fec467d4"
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
  "sessionId": "358511fe-c199-4179-b6c2-9e74fec467d4"
});
check<T.Page<T.Notification> & { unread: number }>({
  "items": [
    {
      "count": 1,
      "createdAt": "2026-12-25T12:35:42.315Z",
      "id": "3368e82b-7871-4705-823c-61f10c2b8f58",
      "kind": "organize_done",
      "locationId": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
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
  "id": "20261225T123542362-manual",
  "path": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/backups/20261225T123542362-manual.db",
  "createdAt": "2026-12-25T12:35:42.364Z",
  "size": 323584,
  "valid": true,
  "schemaVersion": 2,
  "automatic": false
});
check<T.ImportPreview>({
  "token": "ff68add0-ab3b-4b9b-9b36-20311886f4f3",
  "formatVersion": 1,
  "rules": 1,
  "categories": 0,
  "profiles": 0,
  "locations": 1,
  "hasSettings": true,
  "newLocations": [],
  "keptLocations": [
    "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/sandbox/Demo 1"
  ],
  "newDestinations": [],
  "warnings": []
});
check<T.Diagnostics>({
  "version": "0",
  "os": "macOS 26.5.2",
  "arch": "aarch64",
  "dbPath": "/private/var/folders/7s/v1jltd5s7cb51qr2k7kx0fkc0000gn/T/.tmpXlcYxm/d/flowdesk-dev.db",
  "dbSize": 4096,
  "dbOk": true,
  "schemaVersion": 2,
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
      "id": "bb9bc979-8db8-4b9d-b4d2-27c8f5b42fde",
      "name": "Demo 1",
      "status": "ok",
      "detail": null
    }
  ],
  "runningTasks": 0,
  "recentErrors": [
    {
      "timestamp": "2026-12-25T12:35:42.387Z",
      "level": "ERROR",
      "target": "t",
      "message": "m"
    }
  ],
  "diskAvailable": 302493442048,
  "lastBackupAt": "2026-12-25T12:35:42.364Z",
  "onBattery": true
});
check<T.RecoveryItem[]>([]);
