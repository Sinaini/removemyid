// Minimal in-memory chrome.storage for harness.html.
(() => {
  const listeners = [];
  const area = (name) => {
    const data = {};
    return {
      async get(keys) {
        if (keys == null) return { ...data };
        const list = Array.isArray(keys) ? keys : [keys];
        return Object.fromEntries(list.filter((k) => k in data).map((k) => [k, structuredClone(data[k])]));
      },
      async set(items) {
        const changes = {};
        for (const [k, v] of Object.entries(items)) {
          changes[k] = { oldValue: data[k], newValue: structuredClone(v) };
          data[k] = structuredClone(v);
        }
        for (const l of listeners) l(changes, name);
      },
      async remove(keys) {
        for (const k of [].concat(keys)) delete data[k];
      },
      setAccessLevel: async () => {},
    };
  };
  window.chrome = {
    storage: {
      sync: area("sync"),
      session: area("session"),
      local: area("local"),
      onChanged: { addListener: (fn) => listeners.push(fn) },
    },
    runtime: { onInstalled: { addListener() {} }, onStartup: { addListener() {} } },
  };
})();
