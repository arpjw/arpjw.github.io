/** Stable workflow identities across figures; labels also encode every category. */
export const palette: Record<string, { color: string; soft: string; label: string }> = {
  'opencode-deepseek': { color: '#415cd2', soft: '#eef1ff', label: 'DeepSeek v4.1 Flash 1214 Ultrafast' },
  'opencode-inkling': { color: '#8850b5', soft: '#f5eefb', label: 'Inkling 2 Small' },
  'opencode-default': { color: '#087c77', soft: '#e9f5f2', label: 'Savant 1.5 (default)' },
  'opencode-savant': { color: '#95600c', soft: '#faf2e3', label: 'Savant 1.5 (solo)' },
  'codex-gpt-6-astra-medium': { color: '#677384', soft: '#eef1f5', label: 'GPT-6 Astra (Codex)' },
  'opencode-explicit-delegation': { color: '#bc4835', soft: '#fff0eb', label: 'Forced delegation' },
};
