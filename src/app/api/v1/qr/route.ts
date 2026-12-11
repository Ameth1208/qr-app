import { authorize, errorResponse, json, readJson } from "@/lib/qr/http";
import { imageOptions, QrError } from "@/lib/qr/contracts";
import { createDynamicLink } from "@/lib/qr/service";
import { renderQr } from "@/lib/qr/render";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    authorize(request);
    const body = await readJson(request);
    const options = imageOptions(body.format, body.size);
    if (body.mode !== undefined && body.mode !== "dynamic") throw new QrError(400, "INVALID_MODE", "Este endpoint crea códigos dinámicos.");
    const record = await createDynamicLink(body.url);
    return json({ success: true, data: { ...record, format: options.format, size: options.size, qrImage: await renderQr(record.qrData, options) } }, 201);
  } catch (error) { return errorResponse(error); }
}
