# Gemini

Ajuda opcional para os ficheiros que o motor local não consegue colocar. Desligada até a ligares.

## Para que serve

Todos os ficheiros são classificados primeiro no teu Mac. A Gemini só é consultada sobre aqueles em que o motor local não tem confiança, e só se a tiveres ligado. Escolhe entre as categorias que já tens: nunca indica um caminho e nunca move nada.

A integração foi testada com um serviço simulado. A validação com pedidos reais ainda está no [roteiro](/roadmap).

## Ligar

1. Cria uma chave no Google AI Studio.
2. Na FlowDesk, abre **Inteligência artificial** e guarda a chave. Fica no Porta-chaves do macOS.
3. Testa a ligação. Este teste não envia ficheiros.
4. Liga a Gemini e escolhe um nível de privacidade. Começa no nível 1.

## Níveis de privacidade

| Nível | O que pode ser enviado |
| --- | --- |
| 0 | Nada |
| 1 | Nome, tamanho, data e alguns metadados |
| 2 | O mesmo e um excerto do texto, com os e-mails e telefones reconhecidos ocultados |
| 3 | Texto completo ou imagem, com autorização explícita |

O caminho da pasta nunca é enviado. Se for detetada uma palavra-passe, chave, IBAN ou cartão, o texto não é enviado. Essa deteção é automática e **pode falhar**.

## Limites e custos

Podes limitar os pedidos por minuto, por dia e por mês. As respostas ficam em cache e são reutilizadas enquanto as regras, as categorias, o modelo e o nível de privacidade não mudarem.

A Google disponibiliza modalidades gratuitas, sujeitas a disponibilidade, quotas e condições que podem mudar. Se a faturação estiver ativa no projeto da tua chave, a Google pode cobrar os pedidos. A FlowDesk não pode garantir que não haja custos.

## Termos da Google

No plano gratuito, a Google pode usar o conteúdo para melhorar os seus produtos, e este pode ser lido por pessoas. No EEE, na Suíça e no Reino Unido aplicam-se condições diferentes. Lê os termos da Google antes de ligar.

## Sem internet

Se a Gemini não responder, ou se um limite for atingido, o motor local continua sozinho.
