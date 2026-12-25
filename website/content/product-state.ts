import type { Locale } from "@/i18n/routing";

type Text = Record<Locale, string>;
export type FeatureStatus = "ready" | "verify" | "planned";

/**
 * Follows the app's own PROGRESS.md, ROADMAP.md and CHANGELOG.md.
 * "verify" means the code exists but the app's notes still list a check that hasn't been made.
 */
export const FEATURE_GROUPS: { title: Text; items: { name: Text; status: FeatureStatus; note?: Text }[] }[] = [
  {
    title: { en: "Organize", "pt-PT": "Organizar" },
    items: [
      { name: { en: "Automatic organization by category", "pt-PT": "Organização automática por categoria" }, status: "ready" },
      { name: { en: "Simulation before anything moves", "pt-PT": "Simulação antes de mover" }, status: "ready" },
      { name: { en: "Local classification by type, name and content", "pt-PT": "Classificação local por tipo, nome e conteúdo" }, status: "ready" },
      { name: { en: "Custom categories and extensions", "pt-PT": "Categorias e extensões personalizadas" }, status: "ready" },
      { name: { en: "Custom rules with priorities and conflict warnings", "pt-PT": "Regras próprias com prioridades e aviso de conflitos" }, status: "ready" },
      { name: { en: "Four destination modes", "pt-PT": "Quatro modos de destino" }, status: "ready" },
    ],
  },
  {
    title: { en: "Understand", "pt-PT": "Perceber" },
    items: [
      { name: { en: "Duplicate detection by content", "pt-PT": "Deteção de duplicados pelo conteúdo" }, status: "ready" },
      { name: { en: "Storage analysis", "pt-PT": "Análise de armazenamento" }, status: "ready" },
      { name: { en: "Old and large files", "pt-PT": "Ficheiros antigos e grandes" }, status: "ready" },
      { name: { en: "Global search", "pt-PT": "Pesquisa global" }, status: "ready" },
      { name: { en: "File preview", "pt-PT": "Pré-visualização de ficheiros" }, status: "ready" },
      { name: { en: "Archive contents and safe extraction", "pt-PT": "Conteúdo de arquivos e extração segura" }, status: "ready" },
      { name: { en: "Reports", "pt-PT": "Relatórios" }, status: "ready" },
    ],
  },
  {
    title: { en: "Automate", "pt-PT": "Automatizar" },
    items: [
      { name: { en: "Folder monitoring: instant, interval, daily or custom", "pt-PT": "Monitorização de pastas: imediata, por intervalo, diária ou à medida" }, status: "ready" },
      { name: { en: "Menu bar panel", "pt-PT": "Painel da barra de menus" }, status: "verify" },
      { name: { en: "Native notifications", "pt-PT": "Notificações nativas" }, status: "verify" },
      { name: { en: "Open at login", "pt-PT": "Abrir ao iniciar sessão" }, status: "verify" },
      {
        name: { en: "Optional Gemini classification", "pt-PT": "Classificação opcional com Gemini" },
        status: "verify",
        note: { en: "Tested with a simulated service. Not yet validated with real requests.", "pt-PT": "Testada com um serviço simulado. Falta validar com pedidos reais." },
      },
    ],
  },
  {
    title: { en: "Stay in control", "pt-PT": "Manter o controlo" },
    items: [
      { name: { en: "History and undo", "pt-PT": "Histórico e anulação" }, status: "ready" },
      { name: { en: "Recovery after an interruption", "pt-PT": "Recuperação após interrupção" }, status: "ready" },
      { name: { en: "Protection of projects, apps and system folders", "pt-PT": "Proteção de projetos, aplicações e pastas do sistema" }, status: "ready" },
      { name: { en: "Four privacy levels for Gemini", "pt-PT": "Quatro níveis de privacidade para a Gemini" }, status: "ready" },
      { name: { en: "Real Keychain storage and macOS folder permissions", "pt-PT": "Porta-chaves real e permissões de pastas do macOS" }, status: "verify" },
      { name: { en: "Backups of FlowDesk’s own data", "pt-PT": "Backups dos dados da FlowDesk" }, status: "ready" },
    ],
  },
  {
    title: { en: "Feel at home", "pt-PT": "Sentir-se em casa" },
    items: [
      { name: { en: "Customizable dashboard", "pt-PT": "Dashboard personalizável" }, status: "ready" },
      { name: { en: "Light and dark themes", "pt-PT": "Temas claro e escuro" }, status: "ready" },
      { name: { en: "European Portuguese and English", "pt-PT": "Português de Portugal e Inglês" }, status: "ready" },
      { name: { en: "Quick Look and dragging from Finder", "pt-PT": "Quick Look e arrastar a partir do Finder" }, status: "verify" },
      {
        name: { en: "Intel Macs", "pt-PT": "Macs Intel" },
        status: "verify",
        note: { en: "A universal build compiles. It hasn’t been run on an Intel Mac.", "pt-PT": "A versão universal compila. Ainda não foi executada num Mac Intel." },
      },
      { name: { en: "Windows", "pt-PT": "Windows" }, status: "planned" },
    ],
  },
];

export const RELEASES: { version: string; released: string | null; groups: { kind: "added" | "improved" | "fixed" | "security"; items: Text[] }[] }[] = [
  {
    version: "0.1.0",
    released: null,
    groups: [
      {
        kind: "added",
        items: [
          { en: "Organization engine with simulation, rules, four destination modes, a journal, undo and recovery.", "pt-PT": "Motor de organização com simulação, regras, quatro modos de destino, registo de operações, anulação e recuperação." },
          { en: "Interface in Portuguese and English, light and dark themes, and a menu bar panel.", "pt-PT": "Interface em português e inglês, temas claro e escuro, e painel na barra de menus." },
          { en: "Duplicates, storage, old and large files, archives, search, reports, backups and diagnostics.", "pt-PT": "Duplicados, armazenamento, ficheiros antigos e grandes, arquivos, pesquisa, relatórios, backups e diagnóstico." },
          { en: "Optional Gemini, with four privacy levels.", "pt-PT": "Gemini opcional, com quatro níveis de privacidade." },
        ],
      },
      {
        kind: "improved",
        items: [
          { en: "New logo and icons.", "pt-PT": "Novo logótipo e ícones." },
          { en: "The default Gemini model is now gemini-3.5-flash-lite.", "pt-PT": "O modelo predefinido da Gemini passou a ser gemini-3.5-flash-lite." },
        ],
      },
      {
        kind: "security",
        items: [
          { en: "Simulations expire if rules or protections change.", "pt-PT": "As simulações expiram se as regras ou proteções mudarem." },
          { en: "Nothing is placed inside projects or excluded folders.", "pt-PT": "Nada é arrumado dentro de projetos ou pastas excluídas." },
          { en: "Importing a configuration can no longer weaken protections.", "pt-PT": "Importar uma configuração deixou de poder reduzir proteções." },
          { en: "Memory and space limits when reading and extracting archives.", "pt-PT": "Limites de memória e de espaço ao ler e extrair arquivos." },
          { en: "History can’t be cleared, nor a backup restored, while an undo is running.", "pt-PT": "Limpar o histórico ou repor um backup deixou de ser possível durante uma anulação." },
        ],
      },
    ],
  },
];

export const ROADMAP: Record<"released" | "planned", Text[]> = {
  released: [
    { en: "Organization with simulation, rules, history and undo", "pt-PT": "Organização com simulação, regras, histórico e anulação" },
    { en: "Duplicates, storage, search, archives and reports", "pt-PT": "Duplicados, armazenamento, pesquisa, arquivos e relatórios" },
    { en: "Interface in Portuguese and English, light and dark", "pt-PT": "Interface em português e inglês, clara e escura" },
  ],
  planned: [
    { en: "Checking native features by hand: menu bar, notifications, login item and Quick Look", "pt-PT": "Verificar à mão as funções nativas: barra de menus, notificações, arranque automático e Quick Look" },
    { en: "Several days of use with real files, starting with a single folder", "pt-PT": "Vários dias de uso com ficheiros reais, a começar por uma só pasta" },
    { en: "Validating Gemini with real requests", "pt-PT": "Validar a Gemini com pedidos reais" },
    { en: "Developer ID signing and notarization", "pt-PT": "Assinatura Developer ID e notarização" },
    { en: "Dependency audit and fuzzing of file readers", "pt-PT": "Auditoria de dependências e fuzzing dos leitores de ficheiros" },
    { en: "Reading complex files in an isolated process", "pt-PT": "Leitura de ficheiros complexos num processo isolado" },
    { en: "Signed automatic updates", "pt-PT": "Atualizações automáticas assinadas" },
    { en: "Windows version", "pt-PT": "Versão para Windows" },
  ],
};
