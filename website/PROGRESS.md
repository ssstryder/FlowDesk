# Progresso

Atualizado a 25 de dezembro de 2026. O site está completo e **por publicar**.

| Fase | Estado |
| --- | --- |
| Inspeção da app, estrutura, identidade | Concluída |
| Página inicial e demonstrações | Concluída |
| Páginas adicionais e documentação | Concluída |
| SEO, acessibilidade, imagens sociais | Concluída |
| Testes e desempenho | Concluída |

## Verificado

- Tipos, lint e build sem erros. 20 testes unitários.
- 90 testes no browser: Chromium, Firefox, WebKit e iPhone emulado. Outros 12 são ignorados de propósito, por só fazerem sentido em Chromium.
- Sem overflow horizontal de 320 a 2560 px. Sem erros de consola nem pedidos a outros domínios.
- axe-core (WCAG 2.2 AA e boas práticas) sem falhas em todas as páginas, nos dois temas e línguas.
- Todas as ligações internas e âncoras.
- As afirmações do site foram comparadas com o código da app e corrigidas.

## Lighthouse

Build de produção servido localmente, mediana de 3 medições. Na internet os valores vão variar com a rede e o alojamento.

| Página | Formato | Desempenho | Acessibilidade | Boas práticas | SEO | LCP | TBT | CLS |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `/en` | Telemóvel | 100 | 100 | 100 | 100 | 1,06 s | 2 ms | 0 |
| `/en` | Desktop | 100 | 100 | 100 | 100 | 0,29 s | 0 ms | 0 |
| `/pt-PT` | Telemóvel | 100 | 100 | 100 | 100 | 1,05 s | 3 ms | 0 |
| `/pt-PT` | Desktop | 100 | 100 | 100 | 100 | 0,28 s | 0 ms | 0 |

SEO medido com `NEXT_PUBLIC_SITE_URL` definido. Sem essa variável dá 61, porque o site pede para não ser indexado.

## Limitações

- Sem domínio, download, acesso antecipado, contacto nem redes sociais: não existem ainda, por isso não aparecem.
- Privacidade e termos são rascunhos e precisam de revisão jurídica.
- As capturas são da interface real num browser, com dados fictícios, e não da app instalada.
- Não testado em Safari, iPhone ou iPad físicos, nem com leitores de ecrã.
- O analytics opcional não foi testado com um serviço real.

## Alterações fora de `website/`

Só para as ferramentas da app ignorarem esta pasta: `eslint.config.js`, `vite.config.ts` e `src/styles/index.css`. O lint, os tipos, os 40 testes de interface e o build da interface da app continuam a passar.
