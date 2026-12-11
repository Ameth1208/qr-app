import { randomInt } from "node:crypto";
import { db } from "./firebase";
import { collection, doc, getDocs, increment, limit, query, runTransaction, serverTimestamp, updateDoc, where, type FieldValue, type Timestamp } from "firebase/firestore";
import { QrError, validateId, validateUrl } from "./qr/contracts";

export interface ShortUrl {
  id?: string;
  originalUrl: string;
  shortId: string;
  clicks: number;
  createdAt: Timestamp | FieldValue;
  updatedAt: Timestamp | FieldValue;
}

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
function generateShortId(): string {
  return Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join("");
}

async function lookup(shortId: string) {
  validateId(shortId);
  // Existing records use auto-generated document IDs. Always look up the original field.
  const result = await getDocs(query(collection(db, "urls"), where("shortId", "==", shortId), limit(2)));
  if (result.size > 1) {
    // Preserve the original resolver's first-document behavior; management must not edit an ambiguous ID.
    console.warn("Duplicate legacy shortId:", shortId);
  }
  return result;
}

export async function createShortUrl(originalUrl: string): Promise<ShortUrl> {
  const destination = validateUrl(originalUrl);
  for (let attempt = 0; attempt < 12; attempt++) {
    const shortId = generateShortId();
    // Protect existing QR codes, whose document IDs differ from their public IDs.
    if (!(await lookup(shortId)).empty) continue;
    // New documents reserve the code atomically through their document ID. Same collection and fields.
    const ref = doc(db, "urls", shortId);
    const record: ShortUrl = { originalUrl: destination, shortId, clicks: 0, createdAt: serverTimestamp(), updatedAt: serverTimestamp() };
    const created = await runTransaction(db, async (tx) => {
      if ((await tx.get(ref)).exists()) return false;
      tx.set(ref, record);
      return true;
    });
    if (created) return { ...record, id: ref.id };
  }
  throw new QrError(503, "CODE_ALLOCATION_FAILED", "No fue posible reservar un código. Intenta nuevamente.");
}

export async function getShortUrl(shortId: string): Promise<ShortUrl | null> {
  const result = await lookup(shortId);
  if (result.empty) return null;
  if (result.size > 1) throw new QrError(409, "DUPLICATE_CODE", "Hay más de un registro histórico para este código.");
  const snapshot = result.docs[0];
  return { ...(snapshot.data() as ShortUrl), id: snapshot.id };
}

export async function updateShortUrl(shortId: string, originalUrl: string): Promise<ShortUrl> {
  const destination = validateUrl(originalUrl);
  const result = await lookup(shortId);
  if (result.empty) throw new QrError(404, "NOT_FOUND", "Código no encontrado.");
  if (result.size > 1) throw new QrError(409, "DUPLICATE_CODE", "Hay más de un registro histórico para este código.");
  const ref = result.docs[0].ref;
  return runTransaction(db, async (tx) => {
    const snapshot = await tx.get(ref);
    if (!snapshot.exists()) throw new QrError(404, "NOT_FOUND", "Código no encontrado.");
    const updatedAt = serverTimestamp();
    tx.update(ref, { originalUrl: destination, updatedAt });
    return { ...(snapshot.data() as ShortUrl), id: snapshot.id, originalUrl: destination, updatedAt };
  });
}

export async function getOriginalUrl(shortId: string): Promise<string | null> {
  if (!/^[A-Za-z0-9]{6}$/.test(shortId)) return null;
  const result = await lookup(shortId);
  if (result.empty) return null;
  const snapshot = result.docs[0];
  const destination = validateUrl(snapshot.data().originalUrl);
  try {
    await updateDoc(snapshot.ref, { clicks: increment(1), updatedAt: serverTimestamp() });
  } catch (error) {
    // An analytics failure must not break a valid printed QR code.
    console.error("QR click counter failed", error instanceof Error ? error.name : "unknown");
  }
  return destination;
}
