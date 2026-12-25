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

### Segurança
- As simulações expiram se as regras ou proteções mudarem.
- Nada é arrumado dentro de projetos ou pastas excluídas.
- A importação de configuração deixou de poder reduzir proteções.
- Limites de memória e de espaço na leitura e extração de arquivos.
- Limpar o histórico ou repor um backup deixou de ser possível durante uma anulação.
