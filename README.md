# FlowDesk

**Os teus ficheiros. Em perfeita ordem.** — organizador de ficheiros para macOS, local por omissão, com anulação de tudo o que faz.

- Organiza por categoria, com simulação antes de mover e regras próprias.
- Nunca apaga nem substitui ficheiros teus. Cada movimento fica registado e pode ser anulado.
- Deixa em paz projetos, aplicações, ficheiros em uso, ligações simbólicas e o que excluíres.
- **Mapa do disco**: mostra o que ocupa espaço e onde, e sugere o que limpar. Só vai para o Lixo o que escolheres e confirmares.
- Mostra duplicados, ficheiros semelhantes, antigos e grandes, e o conteúdo de arquivos.
- Monitorização, arranque automático e Gemini estão **desligados** até os ligares.

Estado real do projeto: [PROGRESS.md](PROGRESS.md).

## Como usar
1. Na primeira abertura, escolhe o idioma e as pastas. Nada é movido nesta fase.
2. Em **Organizar**, carrega em **Simular** para veres para onde iria cada ficheiro. Podes mudar categorias na tabela.
3. **Executar plano** move os ficheiros. Em **Histórico** podes anular tudo ou um só ficheiro.
4. Em **Mapa do disco**, analisa a pasta pessoal, o disco ou outra pasta. O separador **Onde limpar** junta caches, instaladores antigos e outros candidatos.
5. Em **Definições → Dados** escolhes a frequência e a pasta das cópias de segurança.

O macOS pede autorização na primeira leitura da Secretária, dos Documentos e das Transferências. Para o mapa incluir pastas protegidas, autoriza o FlowDesk em Definições do Sistema → Privacidade e Segurança → Acesso Total ao Disco.

## Ligar o Gemini (opcional)
1. Cria uma chave em [Google AI Studio](https://aistudio.google.com/apikey).
2. Em **Inteligência artificial**, liga o Gemini, cola a chave e carrega em **Guardar**. Fica só no Porta-chaves.
3. Usa **Testar** e escolhe o nível de privacidade. Lê antes [o que é enviado](PRIVACY.md).

## Requisitos
macOS 13 ou posterior. Para desenvolver: Node 24+, Rust 1.101+ (`rustup`) e Xcode Command Line Tools.

## Desenvolvimento
| Comando | O que faz |
| --- | --- |
| `npm install` | Instala as dependências do frontend |
| `npm run app:dev` | Abre a app com recarregamento automático |
| `npm run dev` | Só a interface; com dados fictícios em `http://localhost:1420/tests/browser.html?theme=dark&lang=pt-PT` |
| `npm run check` | Contrato IPC, tipos, lint e todos os testes (cerca de 30 s) |
| `npm run e2e` | Compila uma versão de teste e conduz a app verdadeira numa pasta pessoal temporária. Abre uma janela durante alguns segundos |
| `npm run format` | Formata TypeScript e Rust |

O Rust instalado pelo `rustup` tem de estar no `PATH`: `export PATH="$HOME/.cargo/bin:$PATH"`.

## Compilar
| Comando | Resultado |
| --- | --- |
| `npm run app:build` | `src-tauri/target/release/bundle/macos/FlowDesk.app` (arquitetura deste Mac) |
| `npm run app:build:universal` | `src-tauri/target/universal-apple-darwin/release/bundle/macos/FlowDesk.app` (Apple Silicon e Intel) |

A assinatura é local (ad hoc). A app **não** está assinada com um certificado Apple Developer nem notarizada: noutro Mac, o macOS vai bloqueá-la.

## Onde ficam os dados
- `~/Library/Application Support/com.flowdesk.app`: base de dados e backups (podes escolher outra pasta para os backups)
- `~/Library/Logs/com.flowdesk.app`: logs, com rotação
- Porta-chaves do macOS: chave da Gemini, se a guardares

O modo de desenvolvimento usa uma subpasta `dev` e outra entrada no Porta-chaves.

## Limitações conhecidas
- Anular devolve os ficheiros, mas deixa as pastas vazias que foram criadas.
- O que envias para o Lixo no mapa do disco repõe-se no Finder, não no Histórico do FlowDesk.
- Ficheiros semelhantes são uma estimativa. Compara-os antes de decidir.
- A duração só é lida em MP4, MOV, M4V, M4A, 3GP, MKV, WebM e AVI.
- Não há versão para Windows nem atualizações automáticas.

## Documentação
[Arquitetura](ARCHITECTURE.md) · [Segurança](SECURITY.md) · [Privacidade](PRIVACY.md) · [Plano](IMPLEMENTATION_PLAN.md) · [Roteiro](ROADMAP.md) · [Alterações](CHANGELOG.md)
