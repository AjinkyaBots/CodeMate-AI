const VERSION = '0.52.2';
const BASE = `https://cdn.jsdelivr.net/npm/monaco-editor@${VERSION}/min`;

/** Loads Monaco (the editor engine behind VS Code) from the CDN. */
export function loadMonaco() {
  return new Promise((resolve, reject) => {
    if (window.monaco) return resolve(window.monaco);
    const script = document.createElement('script');
    script.src = `${BASE}/vs/loader.js`;
    script.onerror = () => reject(new Error('Could not load the editor engine. Check your internet connection.'));
    script.onload = () => {
      window.require.config({ paths: { vs: `${BASE}/vs` } });
      // Workers must be same-origin, so wrap the CDN worker in a data: URL.
      window.MonacoEnvironment = {
        getWorkerUrl: () => `data:text/javascript;charset=utf-8,${encodeURIComponent(
          `self.MonacoEnvironment={baseUrl:'${BASE}/'};importScripts('${BASE}/vs/base/worker/workerMain.js');`,
        )}`,
      };
      window.require(['vs/editor/editor.main'], () => {
        defineThemes(window.monaco);
        resolve(window.monaco);
      }, reject);
    };
    document.head.appendChild(script);
  });
}

function defineThemes(monaco) {
  monaco.editor.defineTheme('codemate-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'comment', foreground: '6c7a96', fontStyle: 'italic' },
      { token: 'keyword', foreground: 'c4a7ff' },
      { token: 'string', foreground: '9be8b5' },
      { token: 'number', foreground: 'ffb86b' },
      { token: 'type', foreground: '7dd3fc' },
    ],
    colors: {
      'editor.background': '#16151f',
      'editor.foreground': '#e6e4f2',
      'editorLineNumber.foreground': '#4b4963',
      'editorLineNumber.activeForeground': '#b6b0d9',
      'editor.lineHighlightBackground': '#1f1d2c',
      'editor.selectionBackground': '#4a3f8a88',
      'editorCursor.foreground': '#c4a7ff',
      'editorIndentGuide.background1': '#262436',
      'editorGutter.background': '#16151f',
      'minimap.background': '#16151f',
    },
  });
}

export function languageList(monaco) {
  return monaco.languages.getLanguages()
    .map((l) => ({ id: l.id, name: (l.aliases && l.aliases[0]) || l.id, extensions: l.extensions || [], filenames: l.filenames || [] }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function detectLanguage(monaco, filename) {
  const lower = filename.toLowerCase();
  const langs = languageList(monaco);
  const byName = langs.find((l) => l.filenames.some((f) => f.toLowerCase() === lower));
  if (byName) return byName.id;
  const dot = lower.lastIndexOf('.');
  if (dot === -1) return 'plaintext';
  const ext = lower.slice(dot);
  return langs.find((l) => l.extensions.includes(ext))?.id || 'plaintext';
}

export function extensionFor(monaco, languageId) {
  return languageList(monaco).find((l) => l.id === languageId)?.extensions?.[0] || '.txt';
}
