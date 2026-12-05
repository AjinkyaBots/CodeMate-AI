let configPromise = null;

export class ApiError extends Error {
  constructor(message, code = 'error') {
    super(message);
    this.code = code;
  }
}

export function getConfig() {
  if (!configPromise) {
    configPromise = fetch('api/config.php', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j) => {
        if (!j.ok) throw new ApiError(j.error?.message || 'Could not load configuration.');
        return j.config;
      })
      .catch((err) => {
        configPromise = null;
        throw err instanceof ApiError ? err : new ApiError('Could not reach the server. Is PHP running?', 'network');
      });
  }
  return configPromise;
}

/** Sends one AI request through api/ai.php. */
export async function callAI(payload, signal) {
  let res;
  try {
    res = await fetch('api/ai.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw new ApiError('Cancelled.', 'aborted');
    throw new ApiError('Could not reach the server. Check your connection.', 'network');
  }
  let json;
  try {
    json = await res.json();
  } catch {
    throw new ApiError('The server sent an unreadable answer. It may have timed out, so try a smaller selection.', 'bad_response');
  }
  if (!json.ok) throw new ApiError(json.error?.message || 'Something went wrong.', json.error?.code);
  return json;
}
