# FlowDesk

**Os teus ficheiros. Em perfeita ordem.** — organizador de ficheiros para macOS, local por omissão, com anulação de tudo o que faz.

- Organiza por categoria, com simulação antes de mover e regras próprias.
- Nunca apaga nem substitui ficheiros teus. Cada movimento fica registado e pode ser anulado.
- Deixa em paz projetos, aplicações, ficheiros em uso, ligações simbólicas e o que excluíres.
- Mostra duplicados, ficheiros antigos e grandes, uso de espaço e conteúdo de arquivos.
- Monitorização, arranque automático e Gemini estão **desligados** até os ligares.

Estado real do projeto: [PROGRESS.md](PROGRESS.md).

## Requisitos
macOS 13 ou posterior. Para desenvolver: Node 24+, Rust 1.101+ (`rustup`) e Xcode Command Line Tools.

## Desenvolvimento
| Comando | O que faz |
| --- | --- |
| `npm install` | Instala as dependências do frontend |
| `npm run app:dev` | Abre a app com recarregamento automático |
| `npm run dev` | Só a interface; com dados fictícios em `http://localhost:1420/tests/browser.html?theme=dark&lang=pt-PT` |
| `npm run check` | Contrato IPC, tipos, lint e todos os testes (cerca de 30 s) |
| `npm run format` | Formata TypeScript e Rust |

O Rust instalado pelo `rustup` tem de estar no `PATH`: `export PATH="$HOME/.cargo/bin:$PATH"`.

## Compilar
| Comando | Resultado |
| --- | --- |
| `npm run app:build` | `src-tauri/target/release/bundle/macos/FlowDesk.app` (arquitetura deste Mac) |
| `npm run app:build:universal` | `src-tauri/target/universal-apple-darwin/release/bundle/macos/FlowDesk.app` (Apple Silicon e Intel) |

A assinatura é local (ad hoc). A app **não** está assinada com um certificado Apple Developer nem notarizada: noutro Mac, o macOS vai bloqueá-la.

## Onde ficam os dados
- `~/Library/Application Support/com.flowdesk.app`: base de dados e backups
- `~/Library/Logs/com.flowdesk.app`: logs, com rotação
- Porta-chaves do macOS: chave da Gemini, se a guardares

O modo de desenvolvimento usa uma subpasta `dev` e outra entrada no Porta-chaves.

## Documentação
[Arquitetura](ARCHITECTURE.md) · [Segurança](SECURITY.md) · [Privacidade](PRIVACY.md) · [Plano](IMPLEMENTATION_PLAN.md) · [Roteiro](ROADMAP.md) · [Alterações](CHANGELOG.md)
