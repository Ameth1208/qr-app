import QRCode from "qrcode";
import type { ImageOptions } from "./contracts";

export async function renderQr(data: string, options: ImageOptions) {
  const config = { width: options.size, margin: 4, errorCorrectionLevel: "M" as const };
  if (options.format === "svg") {
    const svg = await QRCode.toString(data, { ...config, type: "svg" });
    return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
  }
  return QRCode.toDataURL(data, config);
}
