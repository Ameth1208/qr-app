"use client";
import { useRef, useState } from "react";
import { createDynamicQR } from "@/app/actions/qr-actions";
import { contentPayload, type ContentType, type Mode, type Wifi, type Contact } from "@/lib/qr/studio-content";
export type { ContentType, Mode } from "@/lib/qr/studio-content";
export type Result = { data: string; shortId?: string; originalUrl?: string; source: string; mode: Mode; type: ContentType };
export function useQrStudio() {
 const [mode, setMode] = useState<Mode>("dynamic"), [type, setType] = useState<ContentType>("website");
 const [url, setUrl] = useState(""), [text, setText] = useState("");
 const [wifi, setWifi] = useState<Wifi>({ ssid: "", password: "", encryption: "WPA" });
 const [card, setCard] = useState<Contact>({ firstName: "", lastName: "", phone: "", email: "" });
 const [result, setResult] = useState<Result | null>(null), [pending, setPending] = useState(false), [error, setError] = useState("");
 const busy = useRef(false);
 const content = { type, url, text, wifi, card };
 let payload: string | null = null;
 try { payload = contentPayload(content, mode); } catch { /* invalid until user enters content */ }
 const stale = !!result && (result.source !== payload || result.mode !== mode || result.type !== type);
 function changeMode(next: Mode) { if (busy.current || next === mode) return; setMode(next); if (next === "dynamic") setType("website"); setResult(null); setError(""); }
 function changeType(next: ContentType) { if (busy.current || next === type) return; if (next !== "website") setMode("static"); setType(next); setResult(null); setError(""); }
 async function generate() {
  if (busy.current) return false;
  setError("");
  try {
   const value = contentPayload(content, mode);
   if (result && !stale) return true; // Avoid allocating another short URL just for visual changes.
   busy.current = true; setPending(true);
   if (mode === "static") setResult({ data: value, source: value, mode, type });
   else {
    const form = new FormData(); form.set("longUrl", value);
    const response = await createDynamicQR(form);
    if (!response.success) throw new Error(response.error);
    setResult({ data: response.data.qrData, shortId: response.data.shortId, originalUrl: response.data.originalUrl, source: value, mode, type });
   }
   return true;
  } catch (err) { setError(err instanceof Error ? err.message : "No se pudo generar el QR."); return false; }
  finally { busy.current = false; setPending(false); }
 }
 return { mode, changeMode, type, changeType, url, setUrl, text, setText, wifi, setWifi, card, setCard, result, stale, pending, error, setError, generate };
}
export type QrStudioState = ReturnType<typeof useQrStudio>;
