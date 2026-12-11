"use client";
import { useState } from "react";
export type Shape = "square" | "rounded" | "dots" | "classy" | "extra-rounded";
export type Corner = "square" | "dot" | "extra-rounded";
export type Appearance = { color: string; background: string; shape: Shape; corner: Corner; logo: string; size: "256" | "512" | "1024" | "2048" };
export const DEFAULT_APPEARANCE: Appearance = { color: "#000000", background: "#ffffff", shape: "square", corner: "square", logo: "", size: "512" };
export function useQrAppearance() {
 const [appearance, setAppearance] = useState<Appearance>(DEFAULT_APPEARANCE);
 function update<K extends keyof Appearance>(key: K, value: Appearance[K]) { setAppearance(previous => ({ ...previous, [key]: value })); }
 return { appearance, update, reset: () => setAppearance({ ...DEFAULT_APPEARANCE }) };
}
