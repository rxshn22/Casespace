/*
  Casespace AI Worker (Cloudflare)
  Holds the secrets so pilot users never need a token. The app sends requests here and this adds the keys.
  Secrets (Cloudflare > this Worker > Settings > Variables and secrets, type Secret):
    GEMINI_KEY    your Google AI Studio key
    FIGMA_TOKEN   your Figma personal access token
  Optional variable (type Text):
    MODEL         Gemini model to try first, optional (leave it empty to use FALLBACKS as they are)
  When a model is busy (503), out of free requests (429) or retired by Google (404, or 400 "no longer available"),
  the next one in FALLBACKS answers instead | a bad key (401, 403) stops right away
  It only answers the Casespace site, and passes data straight through so it stays inside the free plan's CPU limit.
*/
/* newest first | Google retired gemini-2.5-flash for new users (Nov 2026) and points to gemini-3.8-flash */
const FALLBACKS = ["gemini-3.8-flash", "gemini-flash-latest", "gemini-3.5-flash", "gemini-3-flash-preview", "gemini-flash-lite-latest"];
/* retired models (400, 404) are kept here for an hour per Worker instance | how long one model gets to start answering */
const RETIRED = new Map();
const WAIT_MS = 12_000;
/* the model that answered last, tried first next time | per Worker instance */
let lastGood = "";
const ALLOWED = ["https://rxshn22.github.io", "http://localhost:5173", "http://localhost:4173"];

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": ALLOWED.includes(origin) ? origin : ALLOWED[0],
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
      // the app reads which model answered and what was skipped, for the Thinking panel
      "Access-Control-Expose-Headers": "X-Casespace-Model, X-Casespace-Tries",
      Vary: "Origin",
    };
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });

    const url = new URL(request.url);
    if (url.pathname === "/" && request.method === "GET") {
      return reply({ ok: true, gemini: Boolean(env.GEMINI_KEY), figma: Boolean(env.FIGMA_TOKEN), model: env.MODEL || FALLBACKS[0] }, 200, cors);
    }
    // open /test in a browser to see what Google says about the key and model (never shows the key)
    if (url.pathname === "/test" && request.method === "GET") return reply(await selfTest(env), 200, cors);

    if (!ALLOWED.includes(origin)) return reply({ error: "not-allowed" }, 403, cors);

    // AI: the app sends a Gemini request body, the answer streams back as server-sent events
    if (url.pathname === "/ai" && request.method === "POST") {
      // kept as bytes, not parsed, so it can be sent again to the next model
      const body = await request.arrayBuffer();
      const now = Date.now();
      // models Google said are retired are skipped for an hour, so later requests don't spend time on them again
      const models = [...new Set([lastGood, env.MODEL, ...FALLBACKS].filter(Boolean))].filter((m) => !(RETIRED.get(m) > now));
      let upstream;
      let used = "";
      let firstError;
      const tries = [];
      for (const model of models) {
        const t0 = Date.now();
        // a model that hasn't started answering in 12s is skipped (a working one starts streaming in a few seconds), the next one gets a chance
        const stop = new AbortController();
        const timer = setTimeout(() => stop.abort(), WAIT_MS);
        try {
          upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_KEY },
            body,
            signal: stop.signal,
          });
        } catch {
          tries.push(`${model}:timeout:${Date.now() - t0}`);
          upstream = undefined;
          continue;
        } finally {
          clearTimeout(timer);
        }
        tries.push(`${model}:${upstream.status}:${Date.now() - t0}`);
        if (upstream.ok || upstream.status === 401 || upstream.status === 403) {
          used = model;
          if (upstream.ok) lastGood = model;
          break;
        }
        if (upstream.status === 404 || upstream.status === 400) RETIRED.set(model, now + 3_600_000);
        // if every model fails, show the most useful reason: busy or out of requests (429, 5xx) beats retired (400, 404)
        const failed = { status: upstream.status, text: await upstream.text() };
        const busy = (x) => x.status === 429 || x.status >= 500;
        if (!firstError || (!busy(firstError) && busy(failed))) firstError = failed;
      }
      const info = { "X-Casespace-Model": used, "X-Casespace-Tries": tries.join(",") };
      if (!upstream) return reply({ error: { message: "Every Gemini model took too long to start | Try again in a minute" } }, 504, { ...cors, ...info });
      if (!upstream.ok && firstError && upstream.status !== 401 && upstream.status !== 403) {
        return new Response(firstError.text, { status: firstError.status, headers: { ...cors, ...info, "Content-Type": "application/json", "Cache-Control": "no-store" } });
      }
      return pass(upstream, { ...cors, ...info });
    }

    // Figma file, frames and image exports: /figma/files/KEY, /figma/files/KEY/nodes?ids=, /figma/images/KEY?ids=
    if (url.pathname.startsWith("/figma/") && request.method === "GET") {
      const rest = url.pathname.slice("/figma/".length);
      if (!/^(files\/[A-Za-z0-9]+(\/nodes)?|images\/[A-Za-z0-9]+)$/.test(rest)) return reply({ error: "bad-path" }, 400, cors);
      const upstream = await fetch(`https://api.figma.com/v1/${rest}${url.search}`, { headers: { "X-Figma-Token": env.FIGMA_TOKEN } });
      return pass(upstream, cors);
    }

    // the rendered screen images Figma hands back live on its storage, fetched here so the browser can read them
    if (url.pathname === "/figma-render" && request.method === "GET") {
      let target;
      try {
        target = new URL(url.searchParams.get("url") || "");
      } catch {
        return reply({ error: "bad-url" }, 400, cors);
      }
      const host = target.hostname;
      if (target.protocol !== "https:" || !(host.endsWith(".amazonaws.com") || host.endsWith(".figma.com"))) return reply({ error: "bad-url" }, 400, cors);
      return pass(await fetch(target.toString()), cors);
    }

    return reply({ error: "not-found" }, 404, cors);
  },
};

async function selfTest(env) {
  const model = env.MODEL || FALLBACKS[0];
  const base = "https://generativelanguage.googleapis.com/v1beta";
  const body = JSON.stringify({ contents: [{ role: "user", parts: [{ text: "Reply with ok" }] }] });
  const short = async (res) => {
    const text = await res.text();
    try {
      const j = JSON.parse(text);
      if (j.error) return { status: res.status, error: j.error.message, reason: j.error.status };
      if (j.models) return { status: res.status, flashModels: j.models.map((m) => m.name.replace("models/", "")).filter((n) => n.includes("flash")).slice(0, 15) };
      return { status: res.status, answer: j.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") };
    } catch {
      return { status: res.status, text: text.slice(0, 300) };
    }
  };
  const out = { model, hasKey: Boolean(env.GEMINI_KEY), keyStartsWith: (env.GEMINI_KEY || "").slice(0, 3) };
  out.models = await short(await fetch(`${base}/models?pageSize=200`, { headers: { "x-goog-api-key": env.GEMINI_KEY } }));
  out.generateWithHeader = await short(
    await fetch(`${base}/models/${model}:generateContent`, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_KEY }, body }),
  );
  out.generateWithQuery = await short(
    await fetch(`${base}/models/${model}:generateContent?key=${encodeURIComponent(env.GEMINI_KEY)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body }),
  );
  return out;
}

function pass(res, cors) {
  const headers = new Headers(cors);
  headers.set("Content-Type", res.headers.get("Content-Type") || "application/octet-stream");
  headers.set("Cache-Control", "no-store");
  return new Response(res.body, { status: res.status, headers });
}

function reply(body, status, cors) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
}
