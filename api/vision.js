// Función serverless (Vercel): recibe una foto + instrucción y devuelve el texto de Claude.
// Variables de entorno: ANTHROPIC_API_KEY (obligatoria) y APP_PIN (opcional, protege el uso de tu clave).
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();
const TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export default async function handler(req, res) {
  const pinNeeded = !!process.env.APP_PIN;
  if (req.method === "GET") return res.status(200).json({ ok: !!process.env.ANTHROPIC_API_KEY, pin: pinNeeded });
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  if (pinNeeded && req.headers["x-app-pin"] !== process.env.APP_PIN) return res.status(401).json({ error: "pin" });
  const { prompt, image, media_type } = req.body || {};
  if (typeof prompt !== "string" || !prompt || prompt.length > 60000 || typeof image !== "string" || !TYPES.has(media_type)) return res.status(400).json({ error: "bad_request" });
  try {
    const msg = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type, data: image } }, { type: "text", text: prompt }] }],
    });
    if (msg.stop_reason === "refusal") return res.status(422).json({ error: "refusal" });
    return res.status(200).json({ text: msg.content.filter((b) => b.type === "text").map((b) => b.text).join("") });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return res.status(429).json({ error: "rate_limited" });
    if (e instanceof Anthropic.APIError) return res.status(e.status || 502).json({ error: "api_error" });
    return res.status(500).json({ error: "server_error" });
  }
}
