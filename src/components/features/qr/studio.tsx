"use client";
import { useState } from "react";
import Link from "next/link";
import { useQrStudio } from "@/hooks/use-qr-studio";
import { useQrAppearance } from "@/hooks/use-qr-appearance";
import { StudioPreview } from "./studio-preview";
import { StudioShell } from "./studio-shell";
import { StudioContentForm } from "./studio-content-form";
import { StudioDesign } from "./studio-design";
import { Icon } from "./studio-icons";
export function Studio() {
 const q = useQrStudio();
 const { appearance, update, reset } = useQrAppearance();
 const [tab, setTab] = useState<"content" | "design">("content");
 async function generate() {
  const ok = await q.generate();
  if (!ok) { setTab("content"); return; }
  if (window.matchMedia("(max-width: 850px)").matches) document.getElementById("qr-preview")?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
 }
 return <StudioShell active="studio">
  <header className="qrz-page-heading"><div><div className="qrz-overline"><Icon name="qr" size={15}/> STUDIO <span className="qrz-overline-separator"/> CREADOR DE QR</div><h1>Crea tu código QR<span>.</span></h1><p>Diseña, personaliza y comparte. Un generador, todo lo que necesitas.</p></div><Link className="qrz-secondary qrz-api-link" href="/developers"><Icon name="code"/> Integrar API <Icon name="arrow" size={16}/></Link></header>
  <div className="qrz-workspace">
   <section className="qrz-editor qrz-panel" aria-label="Configuración del QR">
    <div className="qrz-editor-header"><div><span className="qrz-overline">ESPACIO DE TRABAJO</span><h2>Configura tu QR</h2></div><span className="qrz-small-meta">{q.mode === "dynamic" ? "Enlace dinámico" : "QR estático"}</span></div>
    <div className="qrz-tab-strip" role="tablist" aria-label="Ajustes del código QR" onKeyDown={e => { if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) { e.preventDefault(); const next = e.key === "Home" ? "content" : e.key === "End" ? "design" : tab === "content" ? "design" : "content"; setTab(next); document.getElementById(`qr-tab-${next}`)?.focus(); } }}>
     <button type="button" role="tab" id="qr-tab-content" aria-selected={tab === "content"} aria-controls="qr-content-panel" tabIndex={tab === "content" ? 0 : -1} onClick={() => setTab("content")}><Icon name="file"/> Contenido</button><button type="button" role="tab" id="qr-tab-design" aria-selected={tab === "design"} aria-controls="qr-design-panel" tabIndex={tab === "design" ? 0 : -1} onClick={() => setTab("design")}><Icon name="settings"/> Diseño</button><span className={`qrz-tab-indicator ${tab}`}/>
    </div>
    <form onSubmit={e => { e.preventDefault(); void generate(); }} noValidate>
     <div className="qrz-editor-body" id="qr-content-panel" role="tabpanel" aria-labelledby="qr-tab-content" hidden={tab !== "content"}><StudioContentForm q={q}/></div>
     <div className="qrz-editor-body" id="qr-design-panel" role="tabpanel" aria-labelledby="qr-tab-design" hidden={tab !== "design"}><StudioDesign appearance={appearance} update={update} reset={reset}/></div>
     <div className="qrz-editor-footer"><div className="qrz-footer-status"><Icon name={q.result && !q.stale ? "check" : "info"} size={17}/><span>{q.pending ? "Creando enlace corto…" : q.result && !q.stale ? "Contenido generado. Personaliza sin crear otro código." : q.stale ? "Hay cambios de contenido sin generar." : "Genera tu código cuando esté listo."}</span></div>{q.error && <div className="qrz-error-text" role="alert"><Icon name="info" size={17}/>{q.error}</div>}<button className="qrz-primary qrz-generate" type="submit" disabled={q.pending || (!!q.result && !q.stale)}>{q.pending ? <><span className="qrz-spinner"/> Generando…</> : q.result && !q.stale ? <><Icon name="check"/> QR generado</> : <><Icon name="qr"/> {q.stale ? "Generar código actualizado" : "Generar código QR"}<Icon name="arrow" size={18}/></>}</button></div>
    </form>
   </section>
   <StudioPreview result={q.result} mode={q.mode} stale={q.stale} pending={q.pending} appearance={appearance} onSize={size => update("size", size)}/>
  </div>
  <div className="qrz-bottom-note"><Icon name="shield" size={17}/><span>Los QR estáticos se generan en tu navegador. Los dinámicos conservan el mismo enlace corto mientras el destino puede cambiar mediante la API.</span></div>
 </StudioShell>;
}
