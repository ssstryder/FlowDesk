# Privacidade

A FlowDesk funciona no teu Mac. Não tem conta, telemetria nem envio automático de relatórios. O único serviço externo é a Gemini, desligada por omissão.

## O que fica guardado no Mac
Caminhos, nomes, tamanhos e datas das pastas que adicionaste, o histórico de movimentos, as definições e os backups destes dados. Os backups não incluem a chave da Gemini. Se escolheres outra pasta para os backups, por exemplo num disco externo ou sincronizada com a cloud, quem lhe aceder pode ver esses dados.

Para procurar semelhantes, a app guarda uma assinatura numérica de cada imagem e texto, sem o conteúdo. Só lê conteúdo se a análise de conteúdo estiver ligada.

O mapa do disco lê nomes, tamanhos e datas. O resultado fica em memória e desaparece quando fechas a app.

## Se ligares a Gemini
Usas a tua própria chave. Só são enviados ficheiros que o motor local não classificou com confiança.

| Nível | O que é enviado |
| --- | --- |
| 0 | Nada |
| 1 | Nome, tamanho, data e alguns metadados |
| 2 | O mesmo e um excerto do texto, com e-mails e números ocultados |
| 3 | Texto completo ou imagem. Exige autorização explícita |

- O caminho da pasta nunca é enviado.
- Se for detetada uma palavra-passe, chave, IBAN ou cartão no texto, o texto não é enviado. A deteção é automática e **pode falhar**.
- As permissões são confirmadas antes de cada pedido. Podes excluir extensões, categorias, regras e localizações.
- No plano gratuito, a Google pode usar o conteúdo para melhorar os seus produtos e este pode ser lido por pessoas. No EEE, Suíça e Reino Unido aplicam-se condições diferentes. Lê os termos da Google antes de ligar.
- Com faturação ativa no projeto da chave, a Google pode cobrar os pedidos.

## O que exportas
Os relatórios omitem caminhos, salvo se os incluíres. O diagnóstico remove os caminhos, mas revê-o antes de o partilhar.

## Apagar tudo
Definições → Dados permite limpar o índice, o histórico e a cache, ou repor a app de fábrica. Os teus ficheiros não são tocados. Antes de limpar o histórico ou de repor a app é criado um backup, que podes apagar na mesma página.
