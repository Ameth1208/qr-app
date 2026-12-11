import { NextRequest, NextResponse } from "next/server";
import { addDoc, collection, deleteDoc, doc, getDocs, limit, query, runTransaction, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

const TOKEN = "diag-7f3a9c2e";

type Probe = { label: string; ok: boolean; result?: unknown; error?: { name?: string; code?: unknown; message?: string; details?: unknown; string: string } };

async function probe(label: string, fn: () => Promise<unknown>): Promise<Probe> {
  try {
    return { label, ok: true, result: await fn() };
  } catch (error) {
    const e = error as { name?: string; code?: unknown; message?: string; details?: unknown };
    return { label, ok: false, error: { name: e?.name, code: e?.code, message: e?.message, details: e?.details, string: String(error) } };
  }
}

async function cleanup(ref: ReturnType<typeof doc>) {
  try {
    await deleteDoc(ref);
    return "cleaned";
  } catch (error) {
    return `cleanup-failed: ${String(error)}`;
  }
}

export async function POST(req: NextRequest) {
  if (req.headers.get("authorization") !== `Bearer ${TOKEN}`) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const settings = (db as unknown as { _settings?: { databaseId?: string; projectId?: string } })._settings ?? {};
  const response: Record<string, unknown> = {
    projectId: settings.projectId ?? null,
    databaseId: settings.databaseId ?? null,
  };

  response.list = await probe("list", async () => {
    const snap = await getDocs(query(collection(db, "urls"), limit(1)));
    return { size: snap.size };
  });

  const idA = "diagprobeA";
  const refA = doc(db, "urls", idA);
  response.txGetMissing = await probe("tx-get-missing", async () => {
    return runTransaction(db, async (tx) => ({ exists: (await tx.get(refA)).exists() }));
  });

  response.txSetCreate = await probe("tx-set-create", async () => {
    const outcome = await runTransaction(db, async (tx) => {
      if ((await tx.get(refA)).exists()) return "already-exists";
      tx.set(refA, { originalUrl: "https://example.com/diag", shortId: idA, clicks: 0, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      return "created";
    });
    return { outcome, cleanup: await cleanup(refA) };
  });

  const idB = "diagprobeB";
  const refB = doc(db, "urls", idB);
  response.setDocCreate = await probe("set-doc-create", async () => {
    await setDoc(refB, { originalUrl: "https://example.com/diag", shortId: idB, clicks: 0, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    return { cleanup: await cleanup(refB) };
  });

  response.addDocCreate = await probe("add-doc-create", async () => {
    const created = await addDoc(collection(db, "urls"), { originalUrl: "https://example.com/diag", shortId: "diagprobeC", clicks: 0, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    return { id: created.id, cleanup: await cleanup(created) };
  });

  return NextResponse.json(response);
}
