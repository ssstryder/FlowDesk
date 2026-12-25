# Organização

Como a FlowDesk decide para onde vai um ficheiro e como o move em segurança.

## Como é classificado um ficheiro

As tuas regras vêm primeiro. Depois, o motor local vê a extensão, o nome, os metadados e, se permitires a análise de conteúdo, o texto. Cada decisão tem um valor de confiança e um motivo que podes ler na simulação.

## Regras

Uma regra tem condições e ações. As condições podem ver o nome, a extensão, o tipo, a categoria, o tamanho, as datas, a idade, o caminho, os metadados ou a confiança, e podem juntar-se com **todas** ou **qualquer**. As ações podem mover o ficheiro, agrupar por data, ignorá-lo, protegê-lo ou mantê-lo longe da Gemini.

As regras correm pela ordem que definires. As que protegem ou ignoram prevalecem sempre, seja qual for a posição.

## O que nunca é tocado

- Pastas do sistema, aplicações e bibliotecas como a das Fotografias.
- Projetos de programação, reconhecidos por sinais como um repositório Git, `package.json` ou `Cargo.toml`.
- Transferências incompletas, bases de dados e máquinas virtuais.
- Tudo o que excluíres por pasta, ficheiro, extensão, padrão ou expressão regular.

## Como se faz um movimento

1. O ficheiro é confirmado outra vez mesmo antes de se mover.
2. A intenção é registada antes de tocar no disco.
3. No mesmo disco, muda-se o nome do ficheiro, sem nunca substituir um que já exista. Se o nome estiver ocupado, o ficheiro recebe um número.
4. Entre discos, o ficheiro é copiado e as duas cópias são comparadas. Só depois se remove o original.

## Anular e recuperar

Anular devolve cada ficheiro se ainda estiver onde a FlowDesk o deixou e não tiver sido substituído. As edições feitas entretanto mantêm-se e, se o nome antigo estiver ocupado, o ficheiro recebe um número. As pastas vazias criadas pelo caminho ficam.

Se uma organização for interrompida, por exemplo por uma falha de energia, a FlowDesk compara os seus registos com o disco no arranque seguinte. O que for ambíguo espera por ti em **Recuperação**.

Anular não recupera ficheiros eliminados fora da FlowDesk nem versões anteriores do conteúdo.
