"use client";
import { useEffect, useRef, useState } from "react";
import type QRCodeStyling from "qr-code-styling";
import type { Appearance } from "@/hooks/use-qr-appearance";
import type { Result, Mode } from "@/hooks/use-qr-studio";
import { Icon } from "./studio-icons";
import { StudioPopover, type Choice } from "./studio-popover";
const FORMATS: Choice<"png" | "svg">[] = [{ value: "png", label: "PNG", detail: "Imagen de mapa de bits", icon: "image" }, { value: "svg", label: "SVG", detail: "Vector escalable", icon: "code" }];
const SIZES: Choice<Appearance["size"]>[] = ["256", "512", "1024", "2048"].map(n => ({ value: n as Appearance["size"], label: `${n} × ${n} px` }));
export function StudioPreview({ result, mode, stale, pending, appearance, onSize }: { result: Result | null; mode: Mode; stale: boolean; pending: boolean; appearance: Appearance; onSize: (value: Appearance["size"]) => void }) {
 const node = useRef<HTMLDivElement>(null), qr = useRef<QRCodeStyling | null>(null);
 const [rendered, setRendered] = useState<{ source: string; appearance: Appearance } | null>(null);
 const [renderError, setRenderError] = useState(""), [actionError, setActionError] = useState(""), [copiedData, setCopiedData] = useState("");
 const [format, setFormat] = useState<"png" | "svg">("png"), [downloading, setDownloading] = useState(false);
 const source = result?.data ?? "https://qrz.vercel.app";
 const ready = rendered?.source === source && rendered?.appearance === appearance;
 const usable = !!result && !stale && !pending && ready;
 useEffect(() => {
  let active = true; const container = node.current; qr.current = null;
  const timer = window.setTimeout(() => {
   void import("qr-code-styling").then(async ({ default: QR }) => {
    if (!active || !container) return;
    const size = Number(appearance.size);
    const instance = new QR({ width: size, height: size, type: "svg", data: source, margin: Math.round(size * .15), qrOptions: { errorCorrectionLevel: appearance.logo ? "H" : "M" }, dotsOptions: { type: appearance.shape, color: appearance.color }, cornersSquareOptions: { type: appearance.corner, color: appearance.color }, cornersDotOptions: { type: appearance.corner === "square" ? "square" : "dot", color: appearance.color }, backgroundOptions: { color: appearance.background }, image: appearance.logo || undefined, imageOptions: { imageSize: .20, margin: Math.max(4, Math.round(size*.015)), crossOrigin: "anonymous" } });
    const raw = await instance.getRawData("svg");
    if (!active || !container) return;
    if (!raw) throw new Error("No se pudo dibujar el QR.");
    container.replaceChildren(); instance.append(container); qr.current = instance;
    setRendered({ source, appearance }); setRenderError("");
   }).catch(() => { if (active) { setRenderError("No se pudo renderizar el QR. Reduce el contenido o retira el logotipo."); setRendered(null); container?.replaceChildren(); } });
  }, 100);
  return () => { active = false; window.clearTimeout(timer); qr.current = null; };
 }, [source, appearance]);
 async function download() {
  if (!usable || !qr.current || downloading) return;
  setDownloading(true); setActionError("");
  try { await qr.current.download({ name: `genqr-${result?.shortId || "static"}-${appearance.size}`, extension: format }); }
  catch { setActionError("No se pudo descargar el archivo."); }
  finally { setDownloading(false); }
 }
 async function copy() { if (!result || stale || pending) return; setActionError(""); try { await navigator.clipboard.writeText(result.data); setCopiedData(result.data); } catch { setActionError("No se pudo copiar. Puedes seleccionar el enlace manualmente."); } }
 return <aside className="qrz-preview qrz-panel" id="qr-preview" aria-label="Vista previa del código">
  <div className="qrz-preview-header"><div><span className="qrz-overline"><span className={`qrz-status-dot ${usable ? "ready" : ""}`}/>{result ? stale ? "CAMBIOS PENDIENTES" : "CÓDIGO GENERADO" : "VISTA PREVIA"}</span><h2>Tu código QR</h2></div><span className="qrz-mode-tag"><Icon name={mode === "dynamic" ? "refresh" : "link"} size={14}/>{mode === "dynamic" ? "Dinámico" : "Estático"}</span></div>
  <div className="qrz-preview-stage" aria-busy={pending || (!ready && !renderError)}>
   <div className="qrz-stage-top"><span><Icon name="eye" size={14}/> {result ? "Previsualización" : "Código de ejemplo"}</span><span>{appearance.size} × {appearance.size}</span></div>
   <div className="qrz-qr-frame"><span className="qrz-frame-corner top-left"/><span className="qrz-frame-corner top-right"/><span className="qrz-frame-corner bottom-left"/><span className="qrz-frame-corner bottom-right"/><div className={`qrz-qr-paper ${ready && !pending ? "is-ready" : "is-waiting"}`} style={{ background: appearance.background }} ref={node} role="img" aria-label={result ? "Código QR generado" : "QR de ejemplo de GenQR"}/>{(pending || (!ready && !renderError)) && <div className="qrz-render-status"><span className="qrz-spinner"/> {pending ? "Generando enlace…" : "Actualizando…"}</div>}{!!renderError && !ready && <div className="qrz-render-status"><Icon name="info"/> No disponible</div>}</div>
   <div className="qrz-stage-bottom"><span>{!result ? "Muestra de diseño · No es tu QR" : stale ? "Regenera el código para aplicar el contenido" : "Escanéalo para comprobar el resultado"}</span></div>
  </div>
  {renderError && !ready && <p className="qrz-error-text" role="alert">{renderError}</p>}
  <div className="qrz-preview-details" aria-live="polite">
   {result?.shortId && !stale ? <><div className="qrz-result-top"><div><span>Código corto</span><strong>{result.shortId}</strong></div><span className="qrz-result-state"><Icon name="check" size={15}/> Enlace creado</span></div><label htmlFor="qr-short-link">Enlace permanente</label><div className="qrz-input-group qrz-copy"><input id="qr-short-link" readOnly value={result.data}/><button type="button" className="qrz-icon-button" aria-label={copiedData === result.data ? "Enlace copiado" : "Copiar enlace"} title={copiedData === result.data ? "Copiado" : "Copiar enlace"} disabled={pending} onClick={() => void copy()}><Icon name={copiedData === result.data ? "check" : "copy"} size={17}/></button><a className="qrz-icon-button" href={result.data} target="_blank" rel="noopener noreferrer" aria-label="Abrir enlace corto (registra una visita)" title="Abrir enlace"><Icon name="external" size={17}/></a></div>{copiedData === result.data && <small role="status" className="qrz-hint">Enlace copiado al portapapeles.</small>}</> : <div className="qrz-preview-note"><div className="qrz-note-icon"><Icon name={stale ? "refresh" : result ? "check" : "qr"} size={19}/></div><div><strong>{stale ? "Contenido modificado" : result ? "QR listo para usar" : "Tu diseño empieza aquí"}</strong><p>{stale ? "Genera el QR de nuevo para descargar el contenido actualizado." : result ? "Tu contenido está dentro del QR. No se ha guardado en Firebase." : "Configura el contenido y genera tu código. También puedes personalizar esta muestra."}</p></div></div>}
  </div>
  <div className="qrz-export"><div className="qrz-export-heading"><h3>Exportar</h3><span>Sin marca de agua</span></div><div className="qrz-export-fields"><div className="qrz-field-label">Formato<StudioPopover label="Formato de descarga" value={format} options={FORMATS} onChange={setFormat}/></div><div className="qrz-field-label">Resolución<StudioPopover label="Resolución" value={appearance.size} options={SIZES} onChange={onSize}/></div></div><button type="button" className="qrz-primary qrz-download-button" disabled={!usable || downloading} onClick={() => void download()}><Icon name="download"/>{downloading ? "Descargando…" : `Descargar ${format.toUpperCase()}`}</button>{actionError && <p className="qrz-error-text" role="alert">{actionError}</p>}</div>
 </aside>;
}
