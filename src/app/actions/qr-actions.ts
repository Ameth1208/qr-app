"use server";
import { createDynamicLink } from "@/lib/qr/service";
import { QrError } from "@/lib/qr/contracts";

export async function createDynamicQR(formData: FormData) {
  try {
    return { success: true as const, data: await createDynamicLink(formData.get("longUrl")) };
  } catch (error) {
    if (!(error instanceof QrError)) {
      const code = (error as { code?: string })?.code;
      console.error("Dynamic QR creation failed", { name: error instanceof Error ? error.name : "unknown", code, message: error instanceof Error ? error.message : String(error) });
      const known = {
        unavailable: "No se pudo conectar con Firebase. Inténtalo de nuevo en unos segundos.",
        "permission-denied": "Firestore rechazó la operación. Revisa las reglas de seguridad.",
        "not-found": "La base de datos de Firestore no existe en este proyecto. Créala en Firebase Console.",
      }[code ?? ""];
      if (known) return { success: false as const, error: known };
    }
    return { success: false as const, error: error instanceof QrError ? error.message : "No fue posible guardar el enlace en Firebase." };
  }
}
