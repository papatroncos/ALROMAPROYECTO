const MONTHS_ES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

/**
 * Formatea YYYY-MM-DD en español sin desplazamientos por zona horaria.
 */
export function formatActaFecha(isoDate) {
  if (typeof isoDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return "";
  }
  const parts = isoDate.split("-");
  const year = parts[0];
  const monthIdx = Number.parseInt(parts[1], 10) - 1;
  const day = Number.parseInt(parts[2], 10);
  const monthName = MONTHS_ES[monthIdx] || "";
  return "Celebrada el día " + day + " de " + monthName + " del " + year + " e∴ v∴";
}

/**
 * Construye un nombre de archivo sugerido limpio para el diálogo de impresión.
 */
export function buildPdfFilename(snapshot) {
  const cleanPart = (val) =>
    String(val || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9_-]+/g, "_")
      .replace(/^_+|_+$/g, "");

  const num = cleanPart(snapshot.numeroAsamblea);
  const tipo = cleanPart(snapshot.tipo);
  const fecha = cleanPart(snapshot.fecha);
  return ["Acta", num, tipo, fecha].filter(Boolean).join("_") || "Acta";
}

/**
 * Construye el documento DOM imprimible del acta de forma segura (sin innerHTML dinámico).
 * Devuelve la referencia a la imagen del encabezado para esperar su carga antes de imprimir.
 */
export function populatePrintDocument(printDoc, snapshot, assetUrls) {
  printDoc.open();
  printDoc.write("<!DOCTYPE html><html lang=\"es\"><head><meta charset=\"UTF-8\"><title></title></head><body></body></html>");
  printDoc.close();

  printDoc.title = buildPdfFilename(snapshot);

  const linkEl = printDoc.createElement("link");
  linkEl.rel = "stylesheet";
  linkEl.href = assetUrls.pdfCssUrl;
  printDoc.head.appendChild(linkEl);

  const main = printDoc.createElement("main");
  main.className = "acta-page";

  // Encabezado gráfico (solo primera página, flujo normal)
  const headerWrap = printDoc.createElement("div");
  headerWrap.className = "acta-header-wrap";
  const headerImg = printDoc.createElement("img");
  headerImg.className = "acta-header-img";
  headerImg.alt = "R.A.C. Peace Universal N.º 192";
  headerImg.src = assetUrls.headerImgUrl;
  headerWrap.appendChild(headerImg);
  main.appendChild(headerWrap);

  // Título dinámico: NÚMERO° ASAMBLEA / TIPO
  const titleEl = printDoc.createElement("h1");
  titleEl.className = "acta-title";
  titleEl.textContent =
    snapshot.numeroAsamblea + "° ASAMBLEA / " + snapshot.tipo.toLocaleUpperCase("es");
  main.appendChild(titleEl);

  // Fecha formal
  const dateEl = printDoc.createElement("p");
  dateEl.className = "acta-date";
  dateEl.textContent = formatActaFecha(snapshot.fecha);
  main.appendChild(dateEl);

  // Grado de los trabajos
  const gradeEl = printDoc.createElement("p");
  gradeEl.className = "acta-grade";
  const gradeLabel = printDoc.createElement("span");
  gradeLabel.className = "acta-grade-label";
  gradeLabel.textContent = "Grado de los trabajos: ";
  const gradeVal = printDoc.createTextNode(snapshot.gradoTrabajo);
  gradeEl.appendChild(gradeLabel);
  gradeEl.appendChild(gradeVal);
  main.appendChild(gradeEl);

  // Apertura (texto plano seguro, respetando párrafos)
  const aperturaWrap = printDoc.createElement("section");
  aperturaWrap.className = "acta-apertura";
  const paragraphs = String(snapshot.apertura || "").split(/\r?\n\r?\n+/);
  paragraphs.forEach((paraText, index) => {
    const p = printDoc.createElement("p");
    p.className = "acta-apertura-paragraph";
    if (index === 0) {
      const labelSpan = printDoc.createElement("span");
      labelSpan.className = "acta-apertura-label";
      labelSpan.textContent = "APERTURA:";
      p.appendChild(labelSpan);
      p.appendChild(printDoc.createTextNode(" " + paraText));
    } else {
      p.textContent = paraText;
    }
    aperturaWrap.appendChild(p);
  });
  main.appendChild(aperturaWrap);

  // 13 roles en orden exacto
  const table = printDoc.createElement("table");
  table.className = "acta-roles";
  const tbody = printDoc.createElement("tbody");

  snapshot.asignaciones.forEach((item) => {
    const tr = printDoc.createElement("tr");
    tr.className = "acta-role-row";

    const tdRole = printDoc.createElement("td");
    tdRole.className = "acta-role-cell";
    tdRole.textContent = item.role;

    const tdCondition = printDoc.createElement("td");
    tdCondition.className = "acta-condition-cell";
    tdCondition.textContent =
      item.estado === "asignado" && typeof item.condicion === "string" ? item.condicion : "";

    const tdPerson = printDoc.createElement("td");
    tdPerson.className = "acta-person-cell";
    if (item.estado === "asignado") {
      tdPerson.textContent = item.personName;
    } else if (item.estado === "desierto") {
      tdPerson.textContent = "Desierto.";
    } else {
      tdPerson.textContent = "";
    }

    tr.appendChild(tdRole);
    tr.appendChild(tdCondition);
    tr.appendChild(tdPerson);
    tbody.appendChild(tr);
  });

  table.appendChild(tbody);
  main.appendChild(table);
  printDoc.body.appendChild(main);

  // Sello circular repetido al pie de cada página
  const footerSealImg = printDoc.createElement("img");
  footerSealImg.className = "acta-footer-seal";
  footerSealImg.alt = "Sello R.A.C. Peace Universal N.º 192";
  footerSealImg.src = assetUrls.footerSealUrl;
  printDoc.body.appendChild(footerSealImg);

  return { headerImg, footerSealImg, linkEl };
}
