import { buildCurrentTenidaSnapshot, getAppState } from "./data-service.js";
import { populatePrintDocument } from "./pdf-template.js";
import { validateNumeroAsamblea } from "./validation.js";

/**
 * Valida que los campos obligatorios de la tenida estén completos antes de generar el PDF.
 */
export function validateTenidaForPdf(appState = getAppState()) {
  const t = appState.tenida;
  const numRes = validateNumeroAsamblea(t.numeroAsamblea);
  if (!t.numeroAsamblea || !numRes.ok) {
    return {
      ok: false,
      field: "numeroAsamblea",
      message: !t.numeroAsamblea ? "Ingresa el número de asamblea." : numRes.message,
    };
  }
  if (!t.tipo) {
    return {
      ok: false,
      field: "tipo",
      message: "Selecciona el Tipo de Tenida.",
    };
  }
  if (!t.fecha) {
    return {
      ok: false,
      field: "fecha",
      message: "Selecciona la fecha.",
    };
  }
  if (!t.gradoTrabajo) {
    return {
      ok: false,
      field: "gradoTrabajo",
      message: "Selecciona el Grado de los trabajos.",
    };
  }
  if (!t.apertura || !t.apertura.trim()) {
    return {
      ok: false,
      field: "apertura",
      message: "Escribe el texto de Apertura.",
    };
  }
  return { ok: true };
}

function waitForImage(imgEl, errorMessage) {
  return new Promise((resolve, reject) => {
    const finish = () => {
      if (typeof imgEl.decode === "function") {
        imgEl.decode().then(resolve).catch(resolve);
      } else {
        resolve();
      }
    };

    if (imgEl.complete) {
      if (imgEl.naturalWidth > 0) {
        finish();
      } else {
        reject(new Error(errorMessage));
      }
      return;
    }

    imgEl.addEventListener("load", finish, { once: true });
    imgEl.addEventListener(
      "error",
      () => reject(new Error(errorMessage)),
      { once: true }
    );
  });
}

function waitForStylesheet(linkEl) {
  return new Promise((resolve) => {
    if (linkEl.sheet) {
      resolve();
      return;
    }
    const timer = setTimeout(resolve, 600);
    linkEl.addEventListener(
      "load",
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true }
    );
    linkEl.addEventListener(
      "error",
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true }
    );
  });
}

/**
 * Abre la vista de impresión A4 del acta actual sin modificar localStorage ni historial.
 */
export async function generateTenidaPdf() {
  const validation = validateTenidaForPdf();
  if (!validation.ok) {
    return validation;
  }

  const snapshot = buildCurrentTenidaSnapshot();
  const printWin = window.open("", "_blank");
  if (!printWin) {
    return {
      ok: false,
      field: null,
      message: "No se pudo abrir la vista del acta. Permite las ventanas emergentes e inténtalo nuevamente.",
    };
  }

  const pdfCssUrl = new URL("./assets/css/pdf.css", window.location.href).href;
  const headerImgUrl = new URL("./assets/images/acta-header.png", window.location.href).href;
  const footerSealUrl = new URL("./assets/images/acta-footer-seal.png", window.location.href).href;

  const { headerImg, footerSealImg, linkEl } = populatePrintDocument(printWin.document, snapshot, {
    pdfCssUrl,
    headerImgUrl,
    footerSealUrl,
  });

  try {
    const fontsReady =
      printWin.document.fonts && printWin.document.fonts.ready
        ? printWin.document.fonts.ready
        : Promise.resolve();

    await Promise.all([
      fontsReady,
      waitForStylesheet(linkEl),
      waitForImage(headerImg, "No se pudo cargar el encabezado del acta."),
      waitForImage(footerSealImg, "No se pudo cargar el sello del acta."),
    ]);

    if (!printWin.closed) {
      printWin.focus();
      printWin.print();
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      field: null,
      message: err && err.message ? err.message : "No se pudo cargar el encabezado del acta.",
    };
  }
}
