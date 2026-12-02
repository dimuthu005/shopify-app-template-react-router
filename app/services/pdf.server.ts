import { PDFDocument, degrees, rgb, StandardFonts } from "pdf-lib";

export async function stampPdf(params: {
  bytes: Uint8Array;
  orderLabel: string;
  email: string;
  tilt?: number;
}) {
  const pdf = await PDFDocument.load(params.bytes, { ignoreEncryption: true });
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const text = `${params.orderLabel} — ${params.email}`;
  const tilt = params.tilt ?? 10;

  for (const page of pdf.getPages()) {
    const { width } = page.getSize();
    page.drawText(text, {
      x: width - 220,
      y: 24,
      size: 9,
      font,
      color: rgb(0.06, 0.46, 0.43),
      rotate: degrees(tilt),
      opacity: 0.85,
    });
  }

  return pdf.save();
}
