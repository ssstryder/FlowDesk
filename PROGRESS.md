# Progresso da FlowDesk

Atualizado em 2026-12-25. Só consta como verificado o que foi realmente executado.

## Fases
| Fase | Estado |
| --- | --- |
| Motor de organização, segurança, anulação e recuperação | Feita |
| Interface, onboarding, barra de menus, idiomas | Feita |
| Análise: armazenamento, mapa do disco, duplicados, semelhantes, antigos, grandes, arquivos | Feita |
| Regras, monitorização, relatórios, backups, diagnóstico | Feita |
| Gemini opcional | Código feito, por testar com uma chave real |
| Verificação manual na app real | Parcial, ver abaixo |
| Distribuição assinada e Windows | Por fazer |

## Verificado por testes automáticos
192 testes, mais tipos, lint e formatação sem avisos.

| Conjunto | Testes |
| --- | --- |
| Movimentação segura, incluindo dois volumes reais e disco cheio | 14 |
| Organização, regras, destinos, anulação e recuperação após interrupção | 18 |
| Gemini: privacidade, limites, falhas e respostas hostis | 12 |
| Índice, duplicados, pesquisa, arquivos, relatórios, backups, monitorização | 14 |
| Regressões da revisão de segurança | 10 |
| Semelhantes, duração, pasta dos backups, mapa do disco e Lixo | 7 |
| Contrato IPC: comandos, frontend e permissões coincidem | 1 |
| Discos religados, exFAT e FAT32, cópias de segurança, migrações, limites, categorias e recuperação | 26 |
| Interface | 85 |
| Ponta a ponta, na app verdadeira em português | 5 |

Os de ponta a ponta fazem o onboarding, simulam, organizam 5 ficheiros, anulam, procuram semelhantes, analisam o disco, usam o painel da barra de menus e confirmam que tudo se mantém depois de o processo ser morto.

Desempenho com 1000 ficheiros sintéticos: simular 0,12 s, organizar 0,84 s, indexar 0,05 s, anular 0,73 s. Mapa do disco: 99 097 ficheiros (16,4 GB) em 0,63 s, com o mesmo total que o `du`.

## Verificado à mão na app real
- Simular, organizar e anular, em inglês: conteúdo e localização iguais ao original; um projeto Git ficou intacto.
- Temas claro e escuro, menu da aplicação, fecho para segundo plano, instância única e saída limpa.
- Duração lida em MP4, MOV e M4A criados pelo macOS.
- Em português: configuração inicial, mapa do disco e limpeza. Cancelar não move nada; confirmar envia para o Lixo verdadeiro.
- Seletor da pasta das cópias, com a cópia seguinte gravada na pasta escolhida.
- Painel da barra de menus: abre com um clique no ícone e fecha ao clicar fora.
- Arrastar um ficheiro do Finder: a app pergunta o que fazer e nada é movido.
- Quick Look com a tecla Espaço.
- Notificações nativas: o macOS aceita-as e guarda-as na Central de Notificações (confirmado nos registos do sistema). A faixa no ecrã não foi observada.

A versão universal (Apple Silicon e Intel) compila e a assinatura ad hoc é válida. Só a versão Apple Silicon foi aberta.

## Implementado, por verificar à mão
- Arranque automático com o Mac e faixa das notificações no ecrã.
- Chave no Porta-chaves real e qualquer pedido real à Gemini. O modelo `gemini-3.5-flash-lite` consta da documentação da Google.
- Pedidos de permissão do macOS para Ambiente de trabalho, Documentos e Transferências reais.
- Execução num Mac Intel.

## Decisões técnicas
- **Limpeza só para o Lixo e sempre confirmada.** Uma limpeza automática contraria a regra de nunca eliminar ficheiros do utilizador.
- **Mapa em memória.** Guardar a lista de tudo o que há no disco seria um risco de privacidade sem vantagem.
- **Semelhantes separados dos duplicados.** Nunca contam como espaço recuperável.
- **Canal de testes próprio.** Não existe WebDriver oficial para apps Tauri em macOS; evitou-se uma dependência não verificada.

## Problemas encontrados
- A primeira simulação do teste de ponta a ponta ignorou todos os ficheiros: tinham segundos de vida e a proteção de ficheiros em escrita funcionou.
- O botão que mostrava um backup no Finder falhava sempre, porque a pasta dos backups não é uma localização autorizada. Tem agora um comando próprio.
- A confirmação da limpeza aparecia solta, fora da janela da app, e podia passar despercebida. Os diálogos nativos estão agora presos à janela principal.
- Uma auditoria a todo o código encontrou 14 falhas importantes, sem nenhuma que apagasse ficheiros. Estão corrigidas: uma migração interrompida impedia a app de abrir; o undo falhava depois de religar um disco externo; a monitorização podia mover ficheiros antigos de subpastas; uma cópia de segurança incompleta contava como boa; uma cópia adulterada podia dar acesso a pastas não autorizadas; em exFAT a falha só surgia a meio.
- Os 22 pontos menores da mesma auditoria estão corrigidos. O parâmetro `temperature` da Gemini ficou como estava: só é ignorado a partir do Gemini 3.6.
- `cargo audit` e `npm audit` não encontraram vulnerabilidades conhecidas (25/12/2026).

## Incompleto
- Fuzzing dos leitores de formatos.
- Adaptador para Windows.

## Limitações conhecidas
- Anular devolve os ficheiros, mas deixa as pastas vazias que foram criadas.
- Se terminares o processo à força, a recuperação acontece no arranque seguinte.
- Volumes sem movimentação exclusiva, como exFAT, são recusados ao adicionar a pasta. Algumas partilhas de rede podem estar no mesmo caso (não testado).
- Repor uma cópia noutro Mac deixa as localizações desativadas e os destinos indisponíveis até os voltares a escolher. O destino aparece como "por confirmar".
- O undo é recusado se uma das pastas se tiver tornado entretanto um projeto (por exemplo, com `git init`).
- O undo após religar um disco foi testado por simulação, não com um disco externo físico.
- Cancelar uma cópia grande entre discos não interrompe a gravação final, por isso pode demorar um momento.
- Cores de destaque personalizadas muito claras têm pouco contraste no tema claro.
- Sem certificado Apple, cada compilação nova é outra app para o Porta-chaves: o macOS pede a palavra-passe uma vez, no primeiro uso da Gemini.
- A confirmação nativa do nível 3 da Gemini foi testada na lógica, não à mão.
- A biblioteca de datas `chrono` deixou de ser mantida (RUSTSEC-2026-0543). Não tem falhas conhecidas nem versão que a substitua.

## Próximos passos
Ver [ROADMAP.md](ROADMAP.md).

## Bloqueado
- Assinatura para distribuição e notarização: não há certificado Apple Developer.
- Atualizações automáticas: não existe servidor. A app mostra "não configurado".
