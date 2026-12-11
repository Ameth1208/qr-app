"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Icon, type IconName } from "./studio-icons";
export type Choice<T extends string> = { value: T; label: string; detail?: string; icon?: IconName };
export function StudioPopover<T extends string>({ label, value, options, onChange, disabled }: { label: string; value: T; options: Choice<T>[]; onChange: (value: T) => void; disabled?: boolean }) {
 const [open, setOpen] = useState(false);
 const root = useRef<HTMLDivElement>(null), trigger = useRef<HTMLButtonElement>(null), choices = useRef<(HTMLButtonElement | null)[]>([]);
 const id = useId();
 const selected = options.find(o => o.value === value);
 function close(returnFocus = false) { setOpen(false); if (returnFocus) trigger.current?.focus(); }
 useEffect(() => {
  if (!open) return;
  const outside = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
  document.addEventListener("pointerdown", outside);
  const frame = requestAnimationFrame(() => choices.current[Math.max(0, options.findIndex(o => o.value === value))]?.focus());
  return () => { document.removeEventListener("pointerdown", outside); cancelAnimationFrame(frame); };
 }, [open, options, value]);
 return <div className="qrz-popover" ref={root} onBlur={e => { if (!root.current?.contains(e.relatedTarget as Node | null)) close(); }}>
  <button type="button" className="qrz-select" ref={trigger} disabled={disabled} aria-label={label + ": " + (selected?.label ?? value)} aria-expanded={open} aria-haspopup="listbox" aria-controls={open ? id : undefined} onClick={() => setOpen(v => !v)} onKeyDown={e => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setOpen(true); } }}><span>{selected?.icon && <Icon name={selected.icon} size={16}/>} {selected?.label ?? value}</span><Icon name="chevron" size={16}/></button>
  {open && <div className="qrz-popover-menu" id={id} role="listbox" aria-label={label} onKeyDown={e => {
   const i = choices.current.findIndex(el => el === document.activeElement);
   if (e.key === "Escape") { e.preventDefault(); close(true); }
   if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) { e.preventDefault(); const n = e.key === "Home" ? 0 : e.key === "End" ? options.length - 1 : (Math.max(i, 0) + (e.key === "ArrowDown" ? 1 : -1) + options.length) % options.length; choices.current[n]?.focus(); }
  }}>{options.map((o,i) => <button key={o.value} ref={el => { choices.current[i] = el; }} type="button" role="option" aria-selected={value === o.value} onClick={() => { onChange(o.value); close(true); }}><span>{o.icon && <Icon name={o.icon} size={16}/>}<span>{o.label}{o.detail && <small>{o.detail}</small>}</span></span>{value === o.value && <Icon name="check" size={16}/>}</button>)}</div>}
 </div>;
}
