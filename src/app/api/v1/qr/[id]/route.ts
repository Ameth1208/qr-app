import { authorize, errorResponse, json, readJson } from "@/lib/qr/http";
import { imageOptions } from "@/lib/qr/contracts";
import { changeDestination, readDynamicLink } from "@/lib/qr/service";
import { renderQr } from "@/lib/qr/render";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context) {
  try {
    authorize(request);
    const { id } = await params;
    const search = new URL(request.url).searchParams;
    const options = imageOptions(search.get("format") ?? undefined, search.has("size") ? Number(search.get("size")) : undefined);
    const record = await readDynamicLink(id);
    return json({ success: true, data: { ...record, format: options.format, size: options.size, qrImage: await renderQr(record.qrData, options) } });
  } catch (error) { return errorResponse(error); }
}
export async function PATCH(request: Request, { params }: Context) {
  try {
    authorize(request);
    const { id } = await params;
    const body = await readJson(request);
    return json({ success: true, data: await changeDestination(id, body.url) });
  } catch (error) { return errorResponse(error); }
}
