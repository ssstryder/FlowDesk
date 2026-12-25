# Progresso da FlowDesk

Atualizado em 2026-12-25. Só consta como verificado o que foi realmente executado.

## Implementado e verificado por testes automáticos
Todos os testes Rust usam pastas temporárias, porta-chaves em memória e Gemini simulada.
- Movimentação segura (14 testes): sem substituição, sem symlinks, verificação por hash, dois volumes reais, falhas em cada ponto crítico.
- Organização, regras, destinos, undo e recuperação após interrupção (18 testes).
- Gemini: privacidade, limites, respostas hostis, cache, chave fora da base de dados (9 testes).
- Índice, duplicados, pesquisa, arquivos, relatórios, backups, monitorização, notificações (12 testes).
- Contrato IPC: comandos, frontend e capabilities coincidem (1 teste); respostas reais do motor aceites pelo TypeScript.
- Desempenho medido com 1000 ficheiros sintéticos: simular 0,10 s, organizar 0,66 s, desfazer 0,71 s.

## Implementado, por verificar
- Camada Tauri (janelas, barra de menus, diálogos, arranque automático, modo de desenvolvimento): compila e a `FlowDesk.app` (Apple Silicon, ad hoc) é gerada; nunca foi aberta.
- Interface React: páginas escritas, mas ainda não revistas nem vistas na aplicação real.
- Porta-chaves real, notificações nativas e permissões de pastas do macOS.
- Gemini real: nenhum pedido foi feito; confirmar o modelo `gemini-flash-lite-latest`.

## Incompleto
- Testes da interface: 39 de 40 passam. `tests/app.test.tsx` procura a tradução `app.pageFailed`, que não existe. O teste de onboarding falhou uma vez durante a build e passou depois.
- Abrir e testar a `FlowDesk.app`; tentar a versão universal (Intel).
- Revisão de segurança independente.
- README, ARCHITECTURE, SECURITY, PRIVACY, CHANGELOG, ROADMAP e IMPLEMENTATION_PLAN.
- `npm run contract` e a sua inclusão em `scripts/check.sh` (hoje: `cargo run -p flowdesk-core --example contract`).
- `cargo fmt` e `prettier --check` ainda não foram corridos.

## Bloqueado
- Assinatura e notarização para distribuição: não há certificado Apple Developer. A build é apenas local (ad hoc).
