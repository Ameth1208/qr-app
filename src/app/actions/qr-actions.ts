"use server";
import { createDynamicLink } from "@/lib/qr/service";
import { QrError } from "@/lib/qr/contracts";

export async function createDynamicQR(formData: FormData) {
  try {
    return { success: true as const, data: await createDynamicLink(formData.get("longUrl")) };
  } catch (error) {
    if (!(error instanceof QrError)) console.error("Dynamic QR creation failed", error instanceof Error ? error.name : "unknown");
    return { success: false as const, error: error instanceof QrError ? error.message : "No fue posible guardar el enlace en Firebase." };
  }
}
