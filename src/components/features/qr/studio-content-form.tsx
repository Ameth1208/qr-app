"use client";
import { useState } from "react";
import type { QrStudioState, ContentType } from "@/hooks/use-qr-studio";
import type { Wifi } from "@/lib/qr/studio-content";
import { Icon, type IconName } from "./studio-icons";
import { StudioPopover, type Choice } from "./studio-popover";
const TYPES: { value: ContentType; label: string; detail: string; icon: IconName }[] = [
 { value: "website", label: "Sitio web", detail: "URL", icon: "link" },
 { value: "text", label: "Texto", detail: "Mensaje", icon: "text" },
 { value: "wifi", label: "Wi-Fi", detail: "Red local", icon: "wifi" },
 { value: "vcard", label: "Contacto", detail: "vCard", icon: "contact" }
];
const ENCRYPTION: Choice<Wifi["encryption"]>[] = [{ value: "WPA", label: "WPA / WPA2", detail: "Red con contraseña" }, { value: "WEP", label: "WEP" }, { value: "nopass", label: "Sin contraseña" }];
export function StudioContentForm({ q }: { q: QrStudioState }) {
 const [showPassword, setShowPassword] = useState(false);
 const [pasteError, setPasteError] = useState("");
 const type = TYPES.find(t => t.value === q.type)!;
 async function paste() { try { q.setUrl(await navigator.clipboard.readText()); setPasteError(""); } catch { setPasteError("Pega el enlace directamente con Ctrl + V o Cmd + V."); } }
 return <div className="qrz-content-stack">
  <div className="qrz-control-section">
   <div className="qrz-section-heading"><span className="qrz-step-number">01</span><div><h3>Tipo de contenido</h3><p>Elige qué abrirá el código al escanearlo.</p></div></div>
   <div className="qrz-content-types" aria-label="Tipo de contenido">{TYPES.map(t => <button type="button" key={t.value} className="qrz-type-card" aria-pressed={q.type === t.value} disabled={q.pending} onClick={() => { q.changeType(t.value); setPasteError(""); }}><span className="qrz-type-icon"><Icon name={t.icon} size={21}/></span><strong>{t.label}</strong><small>{t.detail}</small>{q.type === t.value && <span className="qrz-selected-mark"><Icon name="check" size={12}/></span>}</button>)}</div>
  </div>
  {q.type === "website" && <div className="qrz-control-section">
   <div className="qrz-section-heading"><span className="qrz-step-number">02</span><div><h3>Comportamiento del enlace</h3><p>Decide cómo se almacenará el destino.</p></div></div>
   <div className="qrz-mode-options" aria-label="Tipo de QR">
    <button type="button" disabled={q.pending} aria-pressed={q.mode === "dynamic"} onClick={() => q.changeMode("dynamic")}><span className="qrz-radio"/><span><strong>Dinámico</strong><small>Enlace corto, destino editable</small></span><Icon name="refresh" size={18}/></button>
    <button type="button" disabled={q.pending} aria-pressed={q.mode === "static"} onClick={() => q.changeMode("static")}><span className="qrz-radio"/><span><strong>Estático</strong><small>URL directa, sin almacenamiento</small></span><Icon name="link" size={18}/></button>
   </div>
  </div>}
  <div className="qrz-control-section">
   <div className="qrz-section-heading"><span className="qrz-step-number">{q.type === "website" ? "03" : "02"}</span><div><h3>{type.label === "Sitio web" ? "Enlace de destino" : `Datos de ${type.label.toLowerCase()}`}</h3><p>{q.type === "website" ? "Introduce la dirección que deseas compartir." : "Completa la información que se guardará en el QR."}</p></div></div>
   <fieldset disabled={q.pending} className="qrz-fields" key={q.type}>
    {q.type === "website" && <><label htmlFor="qr-url">URL <span className="qrz-required">*</span></label><div className="qrz-input-group"><Icon name="globe"/><input id="qr-url" type="url" inputMode="url" autoComplete="url" placeholder="https://ejemplo.com" value={q.url} onChange={e => { q.setUrl(e.target.value); q.setError(""); }}/><button type="button" className="qrz-input-action" onClick={() => void paste()}><Icon name="copy" size={15}/><span>Pegar</span></button></div>{pasteError && <p role="status" className="qrz-hint">{pasteError}</p>}</>}
    {q.type === "text" && <><label htmlFor="qr-text">Texto</label><textarea id="qr-text" rows={5} maxLength={1000} placeholder="Escribe el mensaje que quieras compartir..." value={q.text} onChange={e => q.setText(e.target.value)}/><small className="qrz-character-count">{new TextEncoder().encode(q.text).length} / 1000 bytes</small></>}
    {q.type === "wifi" && <><label>Nombre de la red (SSID)<input value={q.wifi.ssid} placeholder="Mi red Wi-Fi" onChange={e => q.setWifi({ ...q.wifi, ssid: e.target.value })}/></label><div className="qrz-field-label">Seguridad<StudioPopover label="Cifrado Wi-Fi" value={q.wifi.encryption} options={ENCRYPTION} onChange={encryption => q.setWifi({ ...q.wifi, encryption })}/></div>{q.wifi.encryption !== "nopass" && <><label htmlFor="qr-password">Contraseña</label><div className="qrz-input-group"><input id="qr-password" autoComplete="off" type={showPassword ? "text" : "password"} value={q.wifi.password} placeholder="Contraseña de la red" onChange={e => q.setWifi({ ...q.wifi, password: e.target.value })}/><button type="button" aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"} className="qrz-icon-button" onClick={() => setShowPassword(v => !v)}><Icon name={showPassword ? "eyeOff" : "eye"}/></button></div></>}</>}
    {q.type === "vcard" && <div className="qrz-contact-fields">{([{ key: "firstName", label: "Nombre", placeholder: "Nombre", type: "text" }, { key: "lastName", label: "Apellido", placeholder: "Apellido", type: "text" }, { key: "phone", label: "Teléfono", placeholder: "+57 300 000 0000", type: "tel" }, { key: "email", label: "Correo", placeholder: "hola@ejemplo.com", type: "email" }] as const).map(f => <label key={f.key}>{f.label}<input type={f.type} placeholder={f.placeholder} value={q.card[f.key]} onChange={e => q.setCard({ ...q.card, [f.key]: e.target.value })}/></label>)}</div>}
   </fieldset>
   <div className="qrz-note"><Icon name={q.mode === "dynamic" ? "link" : "shield"} size={17}/><p>{q.mode === "dynamic" ? <>El QR guarda un enlace corto con un <strong>código de 6 caracteres</strong>. Puedes cambiar su destino mediante la API sin volver a imprimirlo.</> : <>El contenido se codifica directamente en la imagen. <strong>No se envía a Firebase.</strong></>}</p></div>
  </div>
 </div>;
}
