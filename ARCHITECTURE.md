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
| `space` | Mapa do disco: leitura paralela em memória, sugestões e envio para o Lixo |
| `similar` | Semelhantes: hash percetual de imagens, MinHash de textos e nomes sem marcas de versão |
| `index`, `search`, `duplicates`, `storage`, `archives`, `reports`, `backup`, `diagnostics` | Ferramentas |
| `platform` | Interface `Platform`, com adaptador macOS e um substituto sem suporte para outros sistemas |

## Como se move um ficheiro
1. O plano regista a identidade do ficheiro (volume, inode, tamanho, data) e uma impressão das regras e proteções em vigor.
2. Antes de cada movimento confirma-se tudo outra vez. Se as proteções mudaram, o plano expira.
3. A intenção é escrita no journal **antes** de tocar no disco.
4. No mesmo volume usa-se um `rename` que falha se o destino existir. Entre volumes: cópia, sincronização, comparação de hash dos dois ficheiros e só depois se remove o original.
5. No arranque seguinte, qualquer operação incompleta é comparada com o disco. O que for ambíguo fica na página Recuperação.

## Como funciona o mapa do disco
1. Seis threads percorrem a árvore sem seguir ligações nem entrar noutros volumes. Conta-se o espaço realmente ocupado, e cada hard link uma só vez.
2. Os ficheiros com menos de 1 MB são somados por pasta, para a memória não crescer com o disco.
3. A interface pede um nível de cada vez, por número. Uma nova análise invalida os números antigos.
4. Ao limpar, o motor volta a confirmar cada item e usa o Lixo do macOS (`trashItemAtURL`).

## Base de dados
SQLite em modo WAL, com migrações numeradas em `src-tauri/core/migrations`. Antes de migrar é criado um backup. A migração 2 junta `similar_groups`, `similar_entries` e `file_signatures` (cache por caminho, tamanho e data).

## Testes
- **Motor**: Rust, em pastas temporárias, com plataforma, porta-chaves e Gemini simulados.
- **Interface**: a app React completa sobre um motor fictício em memória.
- **Ponta a ponta** (`e2e/`): a app Tauri verdadeira, com WKWebView, IPC, SQLite e disco. O teste em Node envia cliques pelo stdin. Os diálogos nativos ficam de fora.

## Contrato IPC
`src-tauri/tests/contract.rs` garante que `api.ts`, os comandos Rust e as capabilities coincidem. `npm run contract` gera respostas reais do motor e o `tsc` valida-as contra `ipc.ts`.

## Windows
O núcleo compila contra a interface `Platform`. Falta escrever o adaptador e uma versão de `filesystem/mover` para Windows; hoje essas operações devolvem um erro.
