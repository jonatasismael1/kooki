import { config } from "./config.js";
export async function aiRequest(endpoint: "chat/completions" | "audio/transcriptions", body: Record<string, unknown>) {
  if (config.KOOKI_AI_GATEWAY_URL) {
    return fetch(config.KOOKI_AI_GATEWAY_URL, { method: "POST",
      headers: { Authorization: `Bearer ${config.SUPABASE_SERVICE_ROLE_KEY}`, apikey: config.SUPABASE_SERVICE_ROLE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ endpoint, body }), signal: AbortSignal.timeout(120_000), redirect: "error" });
  }
  return fetch("https://openrouter.ai/api/v1/" + endpoint, { method: "POST",
    headers: { Authorization: `Bearer ${config.OPENROUTER_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(body), signal: AbortSignal.timeout(120_000), redirect: "error" });
}
