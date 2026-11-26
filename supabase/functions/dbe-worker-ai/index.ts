// Private transport adapter: OpenRouter credentials remain inside Supabase.
const maxBytes = 8 * 1024 * 1024;
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
Deno.serve(async (req: Request) => {
  // Deployment MUST keep verify_jwt=true: the Supabase gateway verifies the signature.
  // Runtime service-role env may use a newer secret key; authorize the verified JWT claims.
  try {
    const token = req.headers.get("Authorization")?.match(/^Bearer (.+)$/)?.[1];
    const parts = token?.split("."); if (parts?.length !== 3) return reply({ error: "unauthorized" }, 401);
    const encoded = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const claims = JSON.parse(atob(encoded.padEnd(Math.ceil(encoded.length / 4) * 4, "=")));
    if (claims.role !== "service_role" || claims.ref !== "arvelsemmzqzjkjdcgvq" || !Number.isFinite(claims.exp) || claims.exp <= Date.now() / 1000) return reply({ error: "unauthorized" }, 401);
  } catch { return reply({ error: "unauthorized" }, 401); }
  const providerKey = Deno.env.get("OPENROUTER_API_KEY");
  const model = Deno.env.get("OPENROUTER_MODEL") || "google/gemini-2.5-flash-lite";
  const sttModel = Deno.env.get("OPENROUTER_STT_MODEL") || "openai/whisper-large-v3";
  if (req.method === "GET") return reply({ status: providerKey ? "ok" : "configuration_missing", model, stt_model: sttModel }, providerKey ? 200 : 503);
  if (req.method !== "POST") return reply({ error: "method_not_allowed" }, 405);
  if (!providerKey) return reply({ error: "configuration_missing" }, 503);
  try {
    const reader = req.body?.getReader(); if (!reader) return reply({ error: "invalid_input" }, 400);
    const chunks: Uint8Array[] = []; let size = 0;
    while (true) { const part = await reader.read(); if (part.done) break; size += part.value.byteLength;
      if (size > maxBytes) { await reader.cancel(); return reply({ error: "payload_too_large" }, 413); } chunks.push(part.value); }
    const bytes = new Uint8Array(size); let offset = 0; for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    const input = JSON.parse(new TextDecoder().decode(bytes));
    if (!["chat/completions", "audio/transcriptions"].includes(input.endpoint) || !input.body || typeof input.body !== "object" || Array.isArray(input.body)) return reply({ error: "invalid_input" }, 400);
    const payload = { ...input.body, model: input.endpoint === "audio/transcriptions" ? sttModel : model };
    const response = await fetch("https://openrouter.ai/api/v1/" + input.endpoint, {
      method: "POST", headers: { Authorization: `Bearer ${providerKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload), signal: AbortSignal.timeout(110_000), redirect: "error",
    });
    if (!response.ok) { await response.body?.cancel(); return reply({ error: "provider_error", upstream_status: response.status }, response.status); }
    return new Response(response.body, { status: response.status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  } catch { return reply({ error: "ai_transport_failed" }, 502); }
});
