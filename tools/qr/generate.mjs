import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { QRCodeCanvas } from "@loskir/styled-qr-code-node";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Bestemming van de QR-code: de slimme download-redirect op je eigen domein.
const TARGET_URL = "https://buurtbabbel.app/download";

// Huisstijl (zie index.html tailwind.config).
const INK = "#17241C";
const PRIMARY_DARK = "#2A9560";

const outDir = resolve(__dirname, "../../assets/qr");
const svgPath = resolve(outDir, "buurtbabbel-download.svg");
const pngPath = resolve(outDir, "buurtbabbel-download.png");

// Gestylede QR: afgeronde stippen, hoge error-correction voor betrouwbaar
// scannen op drukwerk en ruime quiet zone (margin).
const options = {
  width: 2000,
  height: 2000,
  margin: 80,
  type: "canvas",
  data: TARGET_URL,
  qrOptions: {
    errorCorrectionLevel: "H",
  },
  dotsOptions: {
    type: "dots",
    color: INK,
  },
  cornersSquareOptions: {
    type: "extra-rounded",
    color: INK,
  },
  cornersDotOptions: {
    type: "dot",
    color: PRIMARY_DARK,
  },
  backgroundOptions: {
    color: "#ffffff",
  },
};

async function main() {
  await mkdir(outDir, { recursive: true });

  const qr = new QRCodeCanvas(options);

  await qr.toFile(svgPath, "svg");
  await qr.toFile(pngPath, "png");

  console.log("QR-code gegenereerd:");
  console.log("  URL:", TARGET_URL);
  console.log("  SVG:", svgPath);
  console.log("  PNG:", pngPath, "(2000x2000)");
}

main().catch((err) => {
  console.error("Genereren mislukt:", err);
  process.exit(1);
});
