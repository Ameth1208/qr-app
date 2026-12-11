import { NextRequest, NextResponse } from "next/server";
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, limit, query, runTransaction, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

const TOKEN = "diag-7f3a9c2e";

function fail(label: string, error: unknown) {
  const e = error as { name?: string; code?: unknown; message?: string; details?: unknown };
  return { label, ok: false, name: e?.name, code: e?.code, message: e?.message, details: e?.details, string: String(error) };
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
  const base: Record<string, unknown> = {
    projectId: settings.projectId ?? null,
    databaseId: settings.databaseId ?? null,
    step: req.nextUrl.searchParams.get("step") ?? "config",
  };

  const step = base.step as string;
  const record = { originalUrl: "https://example.com/diag", clicks: 0, createdAt: serverTimestamp(), updatedAt: serverTimestamp() };
  const started = Date.now();

  try {
    if (step === "list") {
      const snap = await getDocs(query(collection(db, "urls"), limit(1)));
      return NextResponse.json({ ...base, ok: true, size: snap.size, elapsedMs: Date.now() - started });
    }
    if (step === "meta") {
      const app = (db as unknown as { app?: { options?: Record<string, unknown> } }).app;
      return NextResponse.json({
        ...base,
        ok: true,
        appOptions: app?.options ?? null,
        settingsKeys: Object.keys(settings),
        settings: JSON.parse(JSON.stringify(settings)),
        elapsedMs: Date.now() - started,
      });
    }
    if (step === "get") {
      const ref = doc(db, "urls", "diagprobeA");
      const snap = await getDoc(ref);
      return NextResponse.json({ ...base, ok: true, exists: snap.exists(), elapsedMs: Date.now() - started });
    }
    if (step === "setmin") {
      const ref = doc(db, "urls", "diagprobeB");
      await setDoc(ref, { originalUrl: "https://example.com/diag", shortId: "diagprobeB", clicks: 0 });
      return NextResponse.json({ ...base, ok: true, cleanup: await cleanup(ref), elapsedMs: Date.now() - started });
    }
    if (step === "setts") {
      const ref = doc(db, "urls", "diagprobeB");
      await setDoc(ref, { ...record, shortId: "diagprobeB" });
      return NextResponse.json({ ...base, ok: true, cleanup: await cleanup(ref), elapsedMs: Date.now() - started });
    }
    if (step === "txget") {
      const ref = doc(db, "urls", "diagprobeA");
      const exists = await runTransaction(db, async (tx) => (await tx.get(ref)).exists());
      return NextResponse.json({ ...base, ok: true, exists });
    }
    if (step === "txset") {
      const ref = doc(db, "urls", "diagprobeA");
      const outcome = await runTransaction(db, async (tx) => {
        if ((await tx.get(ref)).exists()) return "already-exists";
        tx.set(ref, { ...record, shortId: "diagprobeA" });
        return "created";
      });
      return NextResponse.json({ ...base, ok: true, outcome, cleanup: await cleanup(ref) });
    }
    if (step === "setdoc") {
      const ref = doc(db, "urls", "diagprobeB");
      await setDoc(ref, { ...record, shortId: "diagprobeB" });
      return NextResponse.json({ ...base, ok: true, cleanup: await cleanup(ref) });
    }
    if (step === "adddoc") {
      const created = await addDoc(collection(db, "urls"), { ...record, shortId: "diagprobeC" });
      return NextResponse.json({ ...base, ok: true, id: created.id, cleanup: await cleanup(created) });
    }
    return NextResponse.json(base);
  } catch (error) {
    return NextResponse.json({ ...base, ...fail(step, error) }, { status: 500 });
  }
}
