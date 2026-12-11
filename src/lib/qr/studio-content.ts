import { validateUrl } from "./contracts";
export type Mode = "dynamic" | "static";
export type ContentType = "website" | "text" | "wifi" | "vcard";
export type Wifi = { ssid: string; password: string; encryption: "WPA" | "WEP" | "nopass" };
export type Contact = { firstName: string; lastName: string; phone: string; email: string };
export type Content = { type: ContentType; url: string; text: string; wifi: Wifi; card: Contact };
const wifiEscape = (s: string) => s.replace(/[\\;,:\"]/g, "\\$&");
const cardEscape = (s: string) => s.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/[;,]/g, "\\$&");
export function contentPayload(content: Content, mode: Mode): string {
 const { type, url, text, wifi, card } = content;
 let value: string;
 if (mode === "dynamic" && type !== "website") throw new Error("Solo los enlaces web pueden ser dinamicos.");
 if (type === "website") value = validateUrl(url);
 else if (type === "text") { if (!text.trim()) throw new Error("Escribe el contenido del QR."); value = text; }
 else if (type === "wifi") { if (!wifi.ssid.trim()) throw new Error("Introduce el nombre de la red Wi-Fi."); value = `WIFI:T:${wifi.encryption};S:${wifiEscape(wifi.ssid)};P:${wifi.encryption === "nopass" ? "" : wifiEscape(wifi.password)};;`; }
 else { if (!card.firstName.trim() && !card.lastName.trim()) throw new Error("Introduce el nombre del contacto."); value = ["BEGIN:VCARD", "VERSION:3.0", `N:${cardEscape(card.lastName)};${cardEscape(card.firstName)};;;`, `FN:${cardEscape(`${card.firstName} ${card.lastName}`.trim())}`, `TEL;TYPE=CELL:${cardEscape(card.phone)}`, `EMAIL:${cardEscape(card.email)}`, "END:VCARD"].join("\r\n"); }
 if (mode === "static" && new TextEncoder().encode(value).length > 1000) throw new Error("El contenido estático no puede superar 1000 bytes.");
 return value;
}
