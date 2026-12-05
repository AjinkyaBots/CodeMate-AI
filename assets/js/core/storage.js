/**
 * Browser-only storage. Nothing here ever goes to the server except
 * the API key, which is attached to a single AI request at a time.
 */
const NS = 'codemate:';

export const Store = {
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(NS + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(NS + key, JSON.stringify(value));
      return true;
    } catch {
      return false; // storage full or blocked
    }
  },
  remove(key) {
    try { localStorage.removeItem(NS + key); } catch { /* ignore */ }
  },
  wipe() {
    try {
      Object.keys(localStorage).filter((k) => k.startsWith(NS)).forEach((k) => localStorage.removeItem(k));
      Object.keys(sessionStorage).filter((k) => k.startsWith(NS)).forEach((k) => sessionStorage.removeItem(k));
    } catch { /* ignore */ }
  },
};

export const DEFAULT_SETTINGS = {
  provider: 'gemini',
  models: { gemini: '', openai: '', claude: '' }, // empty = provider default
  level: 'beginner',
  rememberKey: true,
  editor: {
    theme: 'codemate-dark',
    fontSize: 14,
    tabSize: 4,
    minimap: true,
    wordWrap: 'off',
    ligatures: true,
    autosave: true,
  },
};

export const Settings = {
  load() {
    const saved = Store.get('settings', {});
    return {
      ...DEFAULT_SETTINGS,
      ...saved,
      models: { ...DEFAULT_SETTINGS.models, ...(saved.models || {}) },
      editor: { ...DEFAULT_SETTINGS.editor, ...(saved.editor || {}) },
    };
  },
  save(settings) {
    return Store.set('settings', settings);
  },
};

/** API keys: kept in localStorage if "remember" is on, otherwise only for this tab. */
export const Keys = {
  get(provider) {
    try {
      const session = JSON.parse(sessionStorage.getItem(NS + 'keys') || '{}');
      if (session[provider]) return session[provider];
    } catch { /* ignore */ }
    return (Store.get('keys', {}) || {})[provider] || '';
  },
  set(provider, key, remember) {
    this.clear(provider);
    if (!key) return;
    if (remember) {
      Store.set('keys', { ...(Store.get('keys', {}) || {}), [provider]: key });
    } else {
      try {
        const session = JSON.parse(sessionStorage.getItem(NS + 'keys') || '{}');
        session[provider] = key;
        sessionStorage.setItem(NS + 'keys', JSON.stringify(session));
      } catch { /* ignore */ }
    }
  },
  clear(provider) {
    const local = Store.get('keys', {}) || {};
    delete local[provider];
    Store.set('keys', local);
    try {
      const session = JSON.parse(sessionStorage.getItem(NS + 'keys') || '{}');
      delete session[provider];
      sessionStorage.setItem(NS + 'keys', JSON.stringify(session));
    } catch { /* ignore */ }
  },
  has(provider) {
    return Boolean(this.get(provider));
  },
};

export function activeModel(config, settings, provider = settings.provider) {
  return settings.models[provider] || config.providers[provider].default_model;
}
