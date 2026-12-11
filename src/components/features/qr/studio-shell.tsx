"use client";
import { useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { Icon } from "./studio-icons";
import { StudioPopover, type Choice } from "./studio-popover";
type Theme = "system" | "light" | "dark";
const THEMES: Choice<Theme>[] = [{ value: "system", label: "Sistema", icon: "monitor" }, { value: "light", label: "Claro", icon: "sun" }, { value: "dark", label: "Oscuro OLED", icon: "moon" }];
let fallbackTheme: Theme = "system";
function readTheme(): Theme { try { const value = localStorage.getItem("genqr-theme"); return value === "dark" || value === "light" || value === "system" ? value : fallbackTheme; } catch { return fallbackTheme; } }
function subscribeTheme(callback: () => void) { window.addEventListener("storage", callback); window.addEventListener("genqr-theme-change", callback); return () => { window.removeEventListener("storage", callback); window.removeEventListener("genqr-theme-change", callback); }; }
export function StudioShell({ active, children }: { active: "studio" | "developers"; children: ReactNode }) {
 const theme = useSyncExternalStore(subscribeTheme, readTheme, (): Theme => "system");
 function changeTheme(value: Theme) { fallbackTheme = value; try { localStorage.setItem("genqr-theme",value); } catch { /* local tab */ } window.dispatchEvent(new Event("genqr-theme-change")); }
 return <main className="qrz" data-theme={theme}>
  <div className="qrz-nav-wrap"><nav className="qrz-nav" aria-label="Navegación principal">
   <Link className="qrz-brand" href="/" aria-label="GenQR inicio"><span className="qrz-brand-mark"><Icon name="qr" size={21}/></span><span>GenQR<span className="qrz-brand-dot">.</span></span></Link>
   <div className={`qrz-nav-links ${active}`}><span className="qrz-nav-indicator"/><Link href="/" aria-current={active === "studio" ? "page" : undefined}><Icon name="qr" size={17}/><span>Studio</span></Link><Link href="/developers" aria-current={active === "developers" ? "page" : undefined}><Icon name="code" size={17}/><span>API</span></Link></div>
   <div className="qrz-nav-tools"><div className="qrz-theme-select"><StudioPopover label="Tema" value={theme} options={THEMES} onChange={changeTheme}/></div></div>
  </nav></div>
  <div className="qrz-container">{children}<footer className="qrz-footer"><Link href="/" className="qrz-footer-brand"><Icon name="qr" size={17}/> GenQR.</Link><span>Creado por <a href="https://amethgm.com" target="_blank" rel="noopener noreferrer">Ameth Galarcio</a></span><Link href="/developers">Documentación API <Icon name="arrow" size={14}/></Link></footer></div>
 </main>;
}
