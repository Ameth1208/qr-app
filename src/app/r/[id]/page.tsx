import { getOriginalUrl } from "@/lib/firebase-actions";
import { redirect, notFound } from "next/navigation";
import type { Metadata } from "next";
import "../../qrz.css";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const metadata: Metadata = { title: "Redirigiendo · GenQR", robots: { index: false, follow: false } };
export default async function RedirectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let destination: string | null;
  try { destination = await getOriginalUrl(id); }
  catch {
    return <main className="qrz qrz-error"><section className="qrz-panel"><h1>No pudimos abrir el enlace</h1><p>Intenta escanear el código de nuevo o contacta al propietario.</p><a className="qrz-primary" href="/">Volver a GenQR</a></section></main>;
  }
  // Next.js redirect/notFound throw control-flow exceptions. Do not catch them.
  if (!destination) notFound();
  redirect(destination);
}
