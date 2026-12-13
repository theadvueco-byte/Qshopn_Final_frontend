/**
 * Short memory for server answers, so going back to a page you just saw is instant.
 *
 * - Only reads (GET) of the owner and admin screens are remembered, for 30 seconds.
 * - Any change (POST, PUT, PATCH, DELETE, which includes login and logout) forgets everything,
 *   so your own changes always show at once.
 * - Sign-in checks, health, notifications and the customer shop are never remembered.
 * - Reloading the browser page starts empty.
 */
export const CACHE_MS = 30 * 1000;

const CACHEABLE = /^\/(admin|api\/admin|api\/owner|owner)(\/|$)/;
const NEVER = /notifications|health|\/auth\//;

export function isCacheable(config) {
  const url = String(config?.url || "").split("?")[0];
  return (config?.method || "get").toLowerCase() === "get" && CACHEABLE.test(url) && !NEVER.test(url);
}

const saved = new Map(); // key -> { at, response }
const running = new Map(); // key -> promise (two parts of a page asking at once share one request)
let generation = 0; // goes up on every clear, so a late answer from before a change is not saved

export function clearRequestCache() {
  generation += 1;
  saved.clear();
  running.clear();
}

// every page gets its own copy, so editing the data on screen cannot change what is remembered
const copy = (response, config) => {
  let data = response.data;
  try {
    data = structuredClone(data);
  } catch {
    /* keep the same object if it cannot be copied */
  }
  return { ...response, data, config };
};

export function cachedAdapter(send) {
  return (config) => {
    const key = [config.url, JSON.stringify(config.params ?? null), config.responseType ?? ""].join("|");

    const hit = saved.get(key);
    if (hit && Date.now() - hit.at < CACHE_MS) return Promise.resolve(copy(hit.response, config));

    let request = running.get(key);
    if (!request) {
      const startedIn = generation;
      request = send(config)
        .then((response) => {
          if (startedIn === generation) saved.set(key, { at: Date.now(), response });
          return response;
        })
        .finally(() => {
          if (running.get(key) === request) running.delete(key);
        });
      running.set(key, request);
    }
    return request.then((response) => copy(response, config));
  };
}
