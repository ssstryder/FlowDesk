# Progresso da FlowDesk

Atualizado em 2026-12-25. Só consta como verificado o que foi realmente executado.

## Verificado por testes automáticos
104 testes: 64 em Rust e 40 na interface, mais tipos e lint sem avisos. Os testes Rust usam pastas temporárias, porta-chaves em memória e Gemini simulada.

| Conjunto | Testes |
| --- | --- |
| Movimentação segura, incluindo dois volumes reais e disco cheio | 14 |
| Organização, regras, destinos, anulação e recuperação após interrupção | 18 |
| Gemini: privacidade, limites, falhas e respostas hostis | 9 |
| Índice, duplicados, pesquisa, arquivos, relatórios, backups, monitorização | 12 |
| Regressões da revisão de segurança | 10 |
| Contrato IPC: comandos, frontend e permissões coincidem | 1 |
| Interface | 40 |

Desempenho com 1000 ficheiros sintéticos: simular 0,12 s, organizar 0,84 s, indexar 0,05 s, anular 0,73 s.

## Verificado na app real
Com uma pasta pessoal temporária e o modo de desenvolvimento:
- Onboarding completo, com uma pasta adicionada.
- Simular, organizar 5 ficheiros e anular: conteúdo e localização iguais ao original; um projeto Git ficou intacto.
- Temas claro e escuro, menu da aplicação, fecho para segundo plano, instância única e saída limpa.

A versão universal (Apple Silicon e Intel) compila e a assinatura ad hoc é válida. Só a versão Apple Silicon foi aberta.

## Implementado, por verificar à mão
- Painel da barra de menus na app real (visto apenas no browser, com dados fictícios).
- Notificações nativas, arranque automático, arrastar ficheiros do Finder e Quick Look.
- Chave no Porta-chaves real e qualquer pedido real à Gemini. O modelo `gemini-3.5-flash-lite` consta da documentação da Google.
- Pedidos de permissão do macOS para Secretária, Documentos e Transferências reais.
- Execução num Mac Intel.

## Incompleto
- `cargo audit` e fuzzing dos leitores de formatos.
- Adaptador para Windows.

## Limitações conhecidas
- Anular devolve os ficheiros, mas deixa as pastas vazias que foram criadas.
- Se terminares o processo à força, a recuperação acontece no arranque seguinte.

## Bloqueado
- Assinatura para distribuição e notarização: não há certificado Apple Developer.
- Atualizações automáticas: não existe servidor. A app mostra "não configurado".
