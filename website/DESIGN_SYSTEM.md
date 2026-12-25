# Sistema de design

**Ideia:** *Intelligent Flow*. Linhas que entram emaranhadas e saem paralelas. É o único elemento expressivo; tudo o resto fica discreto à volta dele.

## Cor

Os tokens vivem no topo de `app/globals.css`, com valores próprios para cada tema. Os componentes usam sempre o token e nunca um hexadecimal solto, exceto em ilustrações.

| Papel | Escuro | Claro |
| --- | --- | --- |
| Fundo / alternado | `#070910` / `#0b0d14` | `#f5f6fc` / `#eceef8` |
| Superfície / elevada | `#111522` / `#191d2d` | `#ffffff` |
| Texto / secundário / discreto | `#f8fafc` / `#a1a8b8` / `#828da3` | `#0d1122` / `#485066` / `#5f6880` |
| Ligações | `#a78bfa` | `#6033d6` |

- **Marca:** violeta `#8b5cf6`, índigo `#6366f1`, azul `#38bdf8`. Os botões usam uma versão mais escura para o texto branco ter contraste.
- **Texto discreto:** mais claro do que o valor pedido no briefing, que não atingia 4,5:1.
- **Gráficos:** cada categoria tem sempre a mesma cor, acompanhada de nome e valor. Há uma tabela alternativa.
- **Texto em gradiente:** só na segunda linha do título principal.

## Tipografia

Geist para tudo e Geist Mono para nomes de ficheiros, caminhos e horas. Títulos com `display`, `h2` e `h3`; introduções com `lede`; notas com `small`. Sem etiquetas em maiúsculas por cima dos títulos.

## Forma e espaço

- Raio: 14 px em janelas, 26 px em painéis, 10 a 13 px em controlos.
- `wrap` define a largura e as margens de todas as secções.
- Numa grelha com texto comprido, a coluna de telemóvel é `minmax(0,1fr)`, para não alargar a página.

## Movimento

- Responde a uma ação ou explica uma mudança. Não há animações de entrada em cada secção.
- Linhas e ciclos decorativos param fora do ecrã.
- Com *movimento reduzido*, tudo passa a imediato e os ciclos param.
- O scroll é sempre o do browser.

## Componentes

| Pasta | Conteúdo |
| --- | --- |
| `components/ui` | Botão principal, interruptor, controlo segmentado, painel, títulos, perguntas |
| `components/product` | Pastas, folhas de ficheiro, moldura de janela, capturas da app |
| `components/demos` | Demonstrações, com a lógica separada em `lib/` |
| `components/animations` | Campo de linhas e apoio ao Motion |
| `components/sections` | Uma secção da página por ficheiro |

## Escrita

- Português de Portugal, a tratar por tu.
- Só se afirma o que a app faz hoje. O que falta verificar aparece como tal em Funcionalidades.
- Os dados das demonstrações são fictícios e dizem que o são.
- A mesma ação tem sempre o mesmo nome.
