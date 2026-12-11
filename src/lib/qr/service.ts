import { createShortUrl, getShortUrl, updateShortUrl, type ShortUrl } from "../firebase-actions";
import { QrError, shortLink, validateUrl } from "./contracts";

export function publicRecord(record: ShortUrl) {
  return {
    shortId: record.shortId,
    qrData: shortLink(record.shortId, process.env.NEXT_PUBLIC_BASE_URL || undefined),
    originalUrl: record.originalUrl,
    clicks: record.clicks,
  };
}

export async function createDynamicLink(value: unknown) {
  const destination = validateUrl(value);
  // Validate the origin before writing a record.
  shortLink("AAAAAA", process.env.NEXT_PUBLIC_BASE_URL || undefined);
  return publicRecord(await createShortUrl(destination));
}

export async function readDynamicLink(id: string) {
  const record = await getShortUrl(id);
  if (!record) throw new QrError(404, "NOT_FOUND", "Código no encontrado.");
  return publicRecord(record);
}

export async function changeDestination(id: string, value: unknown) {
  shortLink(id, process.env.NEXT_PUBLIC_BASE_URL || undefined);
  return publicRecord(await updateShortUrl(id, validateUrl(value)));
}
