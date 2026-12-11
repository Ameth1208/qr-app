export class QrError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
    this.name = "QrError";
  }
}

export const SHORT_ID = /^[A-Za-z0-9]{6}$/;
export const DEFAULT_BASE = "https://qrz.vercel.app";

export function validateUrl(value: unknown): string {
  if (typeof value !== "string" || !value.trim() || value.length > 4096) {
    throw new QrError(400, "INVALID_URL", "Introduce una URL HTTP o HTTPS válida (máximo 4096 caracteres).");
  }
  const input = value.trim();
  try {
    const url = new URL(input);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) throw new Error();
    return url.href;
  } catch {
    throw new QrError(400, "INVALID_URL", "Introduce una URL HTTP o HTTPS válida, sin credenciales.");
  }
}

export function validateId(value: string): string {
  if (!SHORT_ID.test(value)) throw new QrError(404, "NOT_FOUND", "Código no encontrado.");
  return value;
}

export function shortLink(id: string, base = DEFAULT_BASE): string {
  validateId(id);
  let url: URL;
  try { url = new URL(base); } catch { throw new QrError(500, "INVALID_BASE_URL", "Configura NEXT_PUBLIC_BASE_URL."); }
  if (!["https:", "http:"].includes(url.protocol) || url.username || url.password || url.search || url.hash || (url.pathname !== "/" && url.pathname !== "")) {
    throw new QrError(500, "INVALID_BASE_URL", "NEXT_PUBLIC_BASE_URL debe ser un origen HTTP(S), sin path.");
  }
  return `${url.origin}/r/${id}`;
}

export type ImageOptions = { format: "png" | "svg"; size: number };
export function imageOptions(format: unknown = "png", size: unknown = 512): ImageOptions {
  if (format !== "png" && format !== "svg") throw new QrError(400, "INVALID_FORMAT", "Formato permitido: png o svg.");
  if (typeof size !== "number" || !Number.isInteger(size) || size < 128 || size > 2048) {
    throw new QrError(400, "INVALID_SIZE", "El tamaño debe ser un entero entre 128 y 2048.");
  }
  return { format, size };
}

export function objectBody(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new QrError(400, "INVALID_BODY", "Se esperaba un objeto JSON.");
  return value as Record<string, unknown>;
}
