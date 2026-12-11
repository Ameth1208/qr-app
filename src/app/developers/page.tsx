import { StudioShell } from "@/components/features/qr/studio-shell";
import { DeveloperStudio } from "@/components/features/qr/developer-studio";
import "../qrz.css";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "API · GenQR", description: "Crea códigos QR dinámicos desde tu aplicación." };
export default function DevelopersPage() {
 const base = (process.env.NEXT_PUBLIC_BASE_URL || "https://qrz.vercel.app").replace(/\/$/, "");
 return <StudioShell active="developers"><DeveloperStudio base={base}/></StudioShell>;
}
