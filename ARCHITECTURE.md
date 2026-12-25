# Arquitetura

```
React (src/)  ──comandos IPC específicos──▶  Tauri (src-tauri/src)  ──▶  flowdesk-core (src-tauri/core)
      ▲                                              │                         │
      └───────────── eventos ◀───────────────────────┘             SQLite · sistema de ficheiros · Gemini
```

## Camadas
- **`src/`**: interface React 19, TypeScript estrito, Tailwind 4, TanStack Query (dados do motor) e Zustand (estado de interface). Só `src/services/api.ts` fala com o backend. Os tipos estão em `src/types/ipc.ts`.
- **`src-tauri/src`**: janelas, barra de menus, diálogos nativos, arranque automático e comandos. Não contém regras de negócio.
- **`src-tauri/core`**: toda a lógica, sem dependência do Tauri, por isso testável sem interface.

## Módulos do núcleo
| Módulo | Responsabilidade |
| --- | --- |
| `engine` | Ponto de entrada; junta base de dados, tarefas, plataforma e eventos |
| `safety` | Proteções: sistema, projetos, pacotes, exclusões, perfis |
| `organizer` | Descobrir → classificar → planear → executar |
| `filesystem/mover` | Movimentação segura, dentro e entre volumes |
| `recovery` | Histórico, anulação e reconciliação após falhas |
| `classifier`, `rules` | Categorias por extensão, nome e conteúdo; regras do utilizador |
| `ai` | Gemini opcional: permissões, limites, cache, validação de respostas |
| `watcher`, `tasks` | Monitorização, agendamento, tarefas com pausa e cancelamento |
| `index`, `search`, `duplicates`, `storage`, `archives`, `reports`, `backup`, `diagnostics` | Ferramentas |
| `platform` | Interface `Platform`, com adaptador macOS e um substituto sem suporte para outros sistemas |

## Como se move um ficheiro
1. O plano regista a identidade do ficheiro (volume, inode, tamanho, data) e uma impressão das regras e proteções em vigor.
2. Antes de cada movimento confirma-se tudo outra vez. Se as proteções mudaram, o plano expira.
3. A intenção é escrita no journal **antes** de tocar no disco.
4. No mesmo volume usa-se um `rename` que falha se o destino existir. Entre volumes: cópia, sincronização, comparação de hash dos dois ficheiros e só depois se remove o original.
5. No arranque seguinte, qualquer operação incompleta é comparada com o disco. O que for ambíguo fica na página Recuperação.

## Contrato IPC
`src-tauri/tests/contract.rs` garante que `api.ts`, os comandos Rust e as capabilities coincidem. `npm run contract` gera respostas reais do motor e o `tsc` valida-as contra `ipc.ts`.

## Windows
O núcleo compila contra a interface `Platform`. Falta escrever o adaptador e uma versão de `filesystem/mover` para Windows; hoje essas operações devolvem um erro.
