const PACKS = {
  pack_gems_100: { name: "100 Gemme", amountCents: 199, gems: 100 },
  pack_gems_350: { name: "350 Gemme", amountCents: 499, gems: 350 }
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const corsHeaders = {
      "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Stripe-Signature"
    };

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
    if (request.method === "GET" && url.pathname === "/balance") return handleBalance(url, env, corsHeaders);
    if (request.method === "POST" && url.pathname === "/checkout") return handleCheckout(request, env, corsHeaders);
    if (request.method === "POST" && url.pathname === "/webhook") return handleWebhook(request, env);
    return new Response("Not found", { status: 404 });
  }
};

async function handleBalance(url, env, corsHeaders) {
  const playerId = String(url.searchParams.get("playerId") || "").trim();
  if (!playerId) return json({ error: "playerId mancante" }, 400, corsHeaders);
  const gems = Number((await env.WALLET_KV.get(`gems:${playerId}`)) || "0");
  return json({ playerId, gems }, 200, corsHeaders);
}

async function handleCheckout(request, env, corsHeaders) {
  let body;
  try { body = await request.json(); } catch { return json({ error: "JSON non valido" }, 400, corsHeaders); }
  const pack = PACKS[body.packId];
  const playerId = String(body.playerId || "").trim();
  if (!pack || !playerId) return json({ error: "packId o playerId mancante" }, 400, corsHeaders);

  const origin = env.ALLOWED_ORIGIN || "https://example.com";
  const form = new URLSearchParams({
    mode: "payment",
    success_url: `${origin}/?checkout=success`,
    cancel_url: `${origin}/?checkout=cancel`,
    "line_items[0][price_data][currency]": "eur",
    "line_items[0][price_data][product_data][name]": pack.name,
    "line_items[0][price_data][unit_amount]": String(pack.amountCents),
    "line_items[0][quantity]": "1",
    "metadata[playerId]": playerId,
    "metadata[packId]": body.packId,
    "metadata[gems]": String(pack.gems)
  });

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: form.toString()
  });
  const session = await res.json();
  if (!res.ok) return json({ error: session.error?.message || "Errore Stripe" }, 502, corsHeaders);
  return json({ url: session.url, id: session.id }, 200, corsHeaders);
}

async function handleWebhook(request, env) {
  const sigHeader = request.headers.get("Stripe-Signature");
  if (!sigHeader || !env.STRIPE_WEBHOOK_SECRET) return new Response("Firma mancante", { status: 400 });

  const rawBody = await request.text();
  if (!(await verifyStripeSignature(rawBody, sigHeader, env.STRIPE_WEBHOOK_SECRET))) {
    return new Response("Firma non valida", { status: 400 });
  }

  const event = JSON.parse(rawBody);
  const eventKey = `evt:${event.id}`;
  if (await env.WALLET_KV.get(eventKey)) return new Response("Already processed", { status: 200 });

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    if (session.payment_status === "paid") {
      const playerId = session.metadata?.playerId;
      const gemsToAdd = Number(session.metadata?.gems || 0);
      if (playerId && gemsToAdd > 0) {
        const balanceKey = `gems:${playerId}`;
        const current = Number((await env.WALLET_KV.get(balanceKey)) || "0");
        await env.WALLET_KV.put(balanceKey, String(current + gemsToAdd));
      }
    }
  }

  await env.WALLET_KV.put(eventKey, "1", { expirationTtl: 60 * 60 * 24 * 7 });
  return new Response("OK", { status: 200 });
}

async function verifyStripeSignature(payload, header, secret) {
  const parts = Object.fromEntries(header.split(",").map((kv) => kv.split("=")));
  const timestamp = parts.t, expectedSig = parts.v1;
  if (!timestamp || !expectedSig) return false;
  const ageSec = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (!Number.isFinite(ageSec) || ageSec > 300) return false;

  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sigBuf = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${timestamp}.${payload}`));
  const computedHex = [...new Uint8Array(sigBuf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return timingSafeEqual(computedHex, expectedSig);
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", ...headers } });
}
