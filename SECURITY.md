# Segurança

## Regras que o código impõe
- Nunca apaga ficheiros teus de forma automática, nem substitui um ficheiro existente.
- Só trabalha nas pastas e destinos que autorizaste no seletor do macOS.
- Não segue ligações simbólicas: cada pasta do caminho é aberta com `O_NOFOLLOW`.
- O original só é removido depois de a cópia estar verificada por hash.
- Não executa ficheiros. "Abrir" só funciona com tipos de documento conhecidos; o resto é apenas mostrado no Finder.
- Uma importação não enfraquece proteções, não autoriza destinos e não altera a Gemini. Regras e localizações importadas entram desativadas.
- A Gemini só escolhe entre categorias existentes. Nunca fornece caminhos.

## Aplicação
- Cada janela tem uma lista fechada de comandos. Não há comandos genéricos para ler, escrever, executar ou abrir endereços.
- CSP restritiva, sem conteúdo remoto, e navegação bloqueada para fora da app.
- A chave da Gemini está apenas no Porta-chaves.
- Arquivos: extração manual, para uma pasta nova, com limites de tamanho, entradas e espaço livre. Caminhos perigosos e ligações são recusados. A marca de quarentena passa para os ficheiros extraídos.

## Revisão de 25-12-2026
Uma revisão assistida por IA encontrou 13 problemas (3 graves, 5 médios, 5 ligeiros). Todos foram corrigidos; os que se reproduziam têm teste em `src-tauri/core/tests/security.rs`. Não substitui uma auditoria feita por pessoas.

## Limitações
- Não há assinatura Developer ID nem notarização.
- `cargo audit` ainda não foi corrido.
- Os leitores de PDF, imagens, Office e 7z correm no mesmo processo e não foram sujeitos a fuzzing.
- Entre a última verificação e a remoção do original existe um intervalo mínimo em que outro programa pode intervir.

## Comunicar um problema
Fala diretamente com quem mantém o projeto. Não incluas ficheiros pessoais nem chaves.
