# Alterações

## 0.1.0 — em desenvolvimento
- Motor de organização com simulação, regras, quatro modos de destino, journal, anulação e recuperação.
- Interface em português e inglês, temas claro e escuro, painel na barra de menus.
- Duplicados, armazenamento, ficheiros antigos e grandes, arquivos, pesquisa, relatórios, backups e diagnóstico.
- Gemini opcional, com quatro níveis de privacidade.
- Mapa do disco: blocos por tamanho, maiores ficheiros, tipos e sugestões de limpeza, com envio confirmado para o Lixo.
- Ficheiros semelhantes: imagens com o mesmo aspeto, textos parecidos e versões do mesmo nome.
- Duração de vídeo e áudio na pré-visualização.
- Escolha da pasta das cópias de segurança.
- Testes de ponta a ponta sobre a app verdadeira (`npm run e2e`).
- Novo logótipo e ícones.
- Modelo predefinido da Gemini alterado para `gemini-3.5-flash-lite`.

### Corrigido
- O botão que mostra uma cópia de segurança no Finder não funcionava.
- Uma atualização interrompida podia impedir a app de abrir.
- O undo falhava depois de desligar e voltar a ligar um disco externo.
- A monitorização podia mover ficheiros que já estavam na pasta.
- Cópias de segurança incompletas contavam como boas; uma falha automática passa a avisar.
- Discos sem movimentação segura (exFAT) são recusados logo ao adicionar.
- Fechar um editor com alterações pede confirmação.
- Ficheiros deixados no sítio já não gastam o limite das execuções automáticas, e os que têm data no futuro passam a ser organizados.
- "Anular a última" já não encrava quando os ficheiros da última organização desapareceram.
- Cópias grandes entre discos mostram o progresso e podem ser canceladas.
- Painel e armazenamento cerca de três vezes mais rápidos com 300 000 ficheiros.
- Erros de carregamento deixam de aparecer como listas vazias; campos e horários inválidos são assinalados.
- Abrir a app já não faz o macOS pedir a palavra-passe várias vezes: a chave da Gemini só é lida quando é usada.
- Contraste do tema claro corrigido em todos os destaques.
- Tabelas legíveis em janelas estreitas, histórico completo e erros de carregamento visíveis.

### Segurança
- As simulações expiram se as regras ou proteções mudarem.
- Nada é arrumado dentro de projetos ou pastas excluídas.
- A importação de configuração deixou de poder reduzir proteções.
- Repor uma cópia de segurança já não autoriza pastas novas nem altera as definições da Gemini.
- Ficheiros `.sln` e `.csproj` protegidos como projeto.
- Enviar o conteúdo completo à Gemini exige uma confirmação do sistema, e a Gemini respeita as categorias protegidas.
- As cópias de segurança só podem ser lidas pela tua conta.
- Limites de memória e de espaço na leitura e extração de arquivos.
- Limpar o histórico ou repor um backup deixou de ser possível durante uma anulação.
