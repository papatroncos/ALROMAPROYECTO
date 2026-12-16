import { buildCurrentTenidaSnapshot, getAppState } from "./data-service.js";
import { validateTenidaForPdf } from "./pdf-service.js";
import { buildWordDocument, buildWordFilename } from "./word-template.js";

const DOCX_ESM_URL = "https://cdn.jsdelivr.net/npm/docx@8.5.0/+esm";

async function fetchImageBuffer(relativePath) {
  const url = new URL(relativePath, window.location.href).href;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("No se pudo cargar la imagen: " + url);
  }
  return response.arrayBuffer();
}

export function validateTenidaForWord(appState = getAppState()) {
  return validateTenidaForPdf(appState);
}

export async function generateWordFromSnapshot(snapshot) {
  try {
    const [docxModule, headerBuffer, footerBuffer] = await Promise.all([
      import(DOCX_ESM_URL),
      fetchImageBuffer("./assets/images/acta-header.png"),
      fetchImageBuffer("./assets/images/acta-footer-seal.png"),
    ]);

    const docx = docxModule.default || docxModule;
    const doc = buildWordDocument(docx, snapshot, { headerBuffer, footerBuffer });
    const blob = await docx.Packer.toBlob(doc);
    const filename = buildWordFilename(snapshot);

    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);

    return { ok: true };
  } catch (err) {
    console.error("Error generando documento Word (.docx):", err);
    return {
      ok: false,
      field: null,
      message: "No se pudo generar el documento Word (.docx). Verifica tu conexión e inténtalo nuevamente.",
    };
  }
}

export async function generateTenidaWord() {
  const validation = validateTenidaForWord();
  if (!validation.ok) {
    return validation;
  }
  const snapshot = buildCurrentTenidaSnapshot();
  return generateWordFromSnapshot(snapshot);
}
