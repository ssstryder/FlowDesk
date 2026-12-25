# Website da FlowDesk

Site oficial da FlowDesk em Next.js, independente da app desktop: tem as suas próprias dependências, build e testes. Inglês e português de Portugal, temas escuro, claro e do sistema.

![Página inicial](docs/landing-dark-en.webp)

## Desenvolver

Requer Node.js 22 ou posterior.

```bash
npm install
npm run dev          # http://localhost:3200
```

| Comando | O que faz |
| --- | --- |
| `npm run build` e `npm start` | Compila e serve a versão de produção |
| `npm run check` | Tipos, lint, testes unitários, build e testes no browser |
| `npm run test:unit` / `npm run test:e2e` | Só uma parte. Os testes no browser usam o último build |
| `npm run lighthouse` | Mede o site servido por `npm start` (3 medições por página, mediana) |
| `npm run screenshots` | Volta a captar a interface da app (precisa de `npm run dev` na raiz do repositório) |
| `npm run brand` | Gera ícones e imagens sociais a partir do logótipo da app |
| `npm run licenses` | Atualiza a lista de licenças (precisa das dependências da app e do Cargo) |

Na primeira vez, os testes no browser precisam de `npx playwright install chromium firefox webkit`.

## Onde mudar as coisas

| O quê | Ficheiro |
| --- | --- |
| Versão, requisitos, redes sociais, preços desligados | `config/product.ts` |
| Textos do site | `messages/en.json` e `messages/pt-PT.json` |
| Estado das funcionalidades, alterações e roteiro | `content/product-state.ts` |
| Documentação e textos legais | `content/docs/` e `content/legal/` |
| Cores e tipografia | `app/globals.css`, ver [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) |

Um teste falha se as duas línguas não tiverem as mesmas chaves, ou se a versão do site for diferente da versão da app.

## Configuração

Copia `.env.example` para `.env.local`. Tudo é opcional, e o que não estiver definido não aparece. As variáveis são lidas no build.

| Variável | Efeito |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Endereço público. Sem ele, `robots.txt` e as páginas pedem para não serem indexados |
| `NEXT_PUBLIC_DOWNLOAD_URL` | Os botões principais passam a “Descarregar para macOS” |
| `NEXT_PUBLIC_EARLY_ACCESS_URL` | Sem download, os botões passam a pedir acesso antecipado nessa página |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | Mostra o contacto em Suporte |
| `NEXT_PUBLIC_ANALYTICS_*` | Plausible ou Umami. Nada é carregado sem os três valores |

## Publicar

O site ainda **não foi publicado**. Na Vercel:

1. Importa o repositório e escolhe `website` como *Root Directory*. O resto é detetado.
2. Define `NEXT_PUBLIC_SITE_URL` com o domínio final e as outras variáveis que já existirem.
3. Publica primeiro uma pré-visualização, e só depois a produção.

Antes de publicar:

- Completar e rever juridicamente `content/legal/` (entidade responsável, contacto, alojamento, lei aplicável) e retirar o aviso de rascunho em `components/layout/LegalPage.tsx`.
- Confirmar o domínio e o contacto de suporte.
- Ter uma versão da app assinada e notarizada antes de definir o endereço de download.

Noutro servidor: `npm ci && npm run build && npm start`.
