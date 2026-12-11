import { createHash, timingSafeEqual } from "node:crypto";
import { QrError, objectBody } from "./contracts";

const digest = (value: string) => createHash("sha256").update(value).digest();
export function authorize(request: Request) {
  const key = process.env.QR_API_KEY;
  if (!key || key.length < 32) throw new QrError(503, "API_NOT_CONFIGURED", "Configura QR_API_KEY en el servidor.");
  const match = /^Bearer ([^\s]+)$/i.exec(request.headers.get("authorization") || "");
  if (!match || !timingSafeEqual(digest(match[1]), digest(key))) throw new QrError(401, "UNAUTHORIZED", "API key inválida o ausente.");
}

export async function readJson(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    throw new QrError(415, "UNSUPPORTED_MEDIA_TYPE", "Usa application/json.");
  }
  const reader = request.body?.getReader();
  if (!reader) throw new QrError(400, "INVALID_JSON", "Falta el cuerpo JSON.");
  const decoder = new TextDecoder();
  let length = 0;
  let text = "";
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      length += chunk.value.byteLength;
      if (length > 16384) {
        await reader.cancel();
        throw new QrError(413, "PAYLOAD_TOO_LARGE", "Máximo 16 KiB por solicitud.");
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
    text += decoder.decode();
  } finally { reader.releaseLock(); }
  let value: unknown;
  try { value = JSON.parse(text); } catch { throw new QrError(400, "INVALID_JSON", "JSON inválido."); }
  return objectBody(value);
}

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store", ...(status === 401 ? { "WWW-Authenticate": "Bearer" } : {}) } });
}
export function errorResponse(error: unknown) {
  if (error instanceof QrError) return json({ success: false, error: { code: error.code, message: error.message } }, error.status);
  console.error("QR API operation failed", error instanceof Error ? error.name : "unknown");
  return json({ success: false, error: { code: "INTERNAL_ERROR", message: "No fue posible completar la operación." } }, 500);
}
