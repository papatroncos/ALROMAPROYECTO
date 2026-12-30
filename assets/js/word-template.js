import { ATTENDANCE_GROUPS } from "./config.js";
import { formatActaFecha } from "./pdf-template.js";

export function buildWordFilename(snapshot) {
  const cleanPart = (val) =>
    String(val || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9_-]+/g, "_")
      .replace(/^_+|_+$/g, "");

  const num = cleanPart(snapshot.numeroAsamblea);
  const tipo = cleanPart(snapshot.tipo);
  const fecha = cleanPart(snapshot.fecha);
  return ([ "Acta", num, tipo, fecha ].filter(Boolean).join("_") || "Acta") + ".docx";
}

export function buildWordDocument(docx, snapshot, buffers) {
  const {
    AlignmentType,
    BorderStyle,
    Document,
    Footer,
    ImageRun,
    Paragraph,
    Table,
    TableCell,
    TableLayoutType,
    TableRow,
    TextRun,
    WidthType,
  } = docx;

  const fontName = "Times New Roman";
  const children = [];

  if (buffers && buffers.headerBuffer) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 180 },
        children: [
          new ImageRun({
            data: buffers.headerBuffer,
            transformation: { width: 420, height: 115 },
          }),
        ],
      })
    );
  }

  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 100 },
      children: [
        new TextRun({
          text: snapshot.numeroAsamblea + "° ASAMBLEA / " + snapshot.tipo.toLocaleUpperCase("es"),
          bold: true,
          size: 28,
          font: fontName,
        }),
      ],
    })
  );

  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 100 },
      children: [
        new TextRun({
          text: formatActaFecha(snapshot.fecha),
          bold: true,
          size: 24,
          font: fontName,
        }),
      ],
    })
  );

  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 220 },
      children: [
        new TextRun({
          text: "Grado de los trabajos: ",
          bold: true,
          size: 23,
          font: fontName,
        }),
        new TextRun({
          text: snapshot.gradoTrabajo,
          size: 23,
          font: fontName,
        }),
      ],
    })
  );

  const noBorder = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
  const cellBorders = {
    top: noBorder,
    bottom: noBorder,
    left: noBorder,
    right: noBorder,
  };

  const extraSlotsForWord = Array.isArray(snapshot.extraTenidaSlots)
    ? snapshot.extraTenidaSlots
    : [];
  const allAsignaciones = [
    ...snapshot.asignaciones,
    ...extraSlotsForWord.map((slot) => ({
      role: slot.label || "",
      estado: slot.estado || (slot.personId === "__DESIERTO__" ? "desierto" : slot.personId ? "asignado" : "vacio"),
      condicion: slot.condicion || "---",
      personName: slot.personName || "",
    })),
  ];

  const rows = allAsignaciones.map((item) => {
    const condText =
      item.estado === "asignado" && typeof item.condicion === "string" ? item.condicion : "";
    const personText =
      item.estado === "asignado"
        ? item.personName
        : item.estado === "desierto"
          ? "Desierto."
          : "";

    return new TableRow({
      cantSplit: true,
      children: [
        new TableCell({
          borders: cellBorders,
          width: { size: 1250, type: WidthType.DXA },
          children: [
            new Paragraph({
              spacing: { before: 20, after: 20 },
              children: [
                new TextRun({
                  text:
                    (snapshot.cargoLabelOverrides &&
                      typeof snapshot.cargoLabelOverrides[item.role] === "string" &&
                      snapshot.cargoLabelOverrides[item.role].trim()) ||
                    item.role,
                  bold: true,
                  size: 23,
                  font: fontName,
                }),
              ],
            }),
          ],
        }),
        new TableCell({
          borders: cellBorders,
          width: { size: 650, type: WidthType.DXA },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { before: 20, after: 20 },
              children: [
                new TextRun({
                  text: condText,
                  bold: true,
                  size: 23,
                  font: fontName,
                }),
              ],
            }),
          ],
        }),
        new TableCell({
          borders: cellBorders,
          width: { size: 7738, type: WidthType.DXA },
          children: [
            new Paragraph({
              spacing: { before: 20, after: 20 },
              children: [
                new TextRun({
                  text: personText,
                  size: 23,
                  font: fontName,
                }),
              ],
            }),
          ],
        }),
      ],
    });
  });

  children.push(
    new Table({
      width: { size: 9638, type: WidthType.DXA },
      borders: {
        top: noBorder,
        bottom: noBorder,
        left: noBorder,
        right: noBorder,
        insideHorizontal: noBorder,
        insideVertical: noBorder,
      },
      rows,
    })
  );

  const distData = (snapshot && snapshot.attendanceDistribution) || {};
  ATTENDANCE_GROUPS.forEach(({ key, label }) => {
    const entries = Array.isArray(distData[key]) ? distData[key] : [];
    const names = entries
      .map((entry) => {
        if (entry && typeof entry === "object") {
          if (entry.isDesierto) return "Desierto.";
          if (typeof entry.personName === "string") return entry.personName.trim();
        }
        if (typeof entry === "string") {
          return entry.trim();
        }
        return "";
      })
      .filter(Boolean);

    const displayList = names.length > 0 ? names : ["______________________________"];
    const groupRows = displayList.map(
      (nameText, idx) =>
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              borders: cellBorders,
              width: { size: 2750, type: WidthType.DXA },
              margins: { top: 20, bottom: 20, left: 0, right: 120 },
              children: [
                new Paragraph({
                  spacing: { before: idx === 0 ? 160 : 20, after: 20 },
                  children: [
                    new TextRun({
                      text: idx === 0 ? label : "",
                      bold: idx === 0,
                      size: 22,
                      font: fontName,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              borders: cellBorders,
              width: { size: 6888, type: WidthType.DXA },
              margins: { top: 20, bottom: 20, left: 60, right: 0 },
              children: [
                new Paragraph({
                  spacing: { before: idx === 0 ? 160 : 20, after: 20 },
                  children: [
                    new TextRun({
                      text: nameText,
                      size: 22,
                      font: fontName,
                    }),
                  ],
                }),
              ],
            }),
          ],
        })
    );

    children.push(
      new Table({
        width: { size: 9638, type: WidthType.DXA },
        layout: TableLayoutType ? TableLayoutType.FIXED : undefined,
        columnWidths: [2750, 6888],
        borders: {
          top: noBorder,
          bottom: noBorder,
          left: noBorder,
          right: noBorder,
          insideHorizontal: noBorder,
          insideVertical: noBorder,
        },
        rows: groupRows,
      })
    );
  });

  const trazadosList = Array.isArray(snapshot?.trazadosAnteriores)
    ? snapshot.trazadosAnteriores.filter(
        (item) =>
          item &&
          typeof item.fecha === "string" &&
          /^\d{4}-\d{2}-\d{2}$/.test(item.fecha) &&
          (item.aprobacion === "unanimidad" || item.aprobacion === "mayoria")
      )
    : [];

  trazadosList.forEach((item, idx) => {
    const [yyyy, mm, dd] = item.fecha.split("-");
    const formattedFecha = `${dd}/${mm}/${yyyy}`;
    const aprobText =
      item.aprobacion === "unanimidad"
        ? " Fue Aprobado por Unanimidad."
        : " Fue Aprobado por Mayoría.";
    children.push(
      new Paragraph({
        spacing: { before: idx === 0 ? 160 : 40, after: 40 },
        children: [
          new TextRun({
            text: `TRAZADO DE LA TEN∴ ANTERIOR (${formattedFecha}):`,
            bold: true,
            underline: {},
            size: 22,
            font: fontName,
          }),
          new TextRun({
            text: aprobText,
            size: 22,
            font: fontName,
          }),
        ],
      })
    );
  });

  if (snapshot?.bajoMallete) {
    children.push(
      new Paragraph({
        spacing: { before: trazadosList.length === 0 ? 160 : 40, after: 40 },
        children: [
          new TextRun({
            text: "TRAZADO DE LA TEN∴ ANTERIOR:",
            bold: true,
            underline: {},
            size: 22,
            font: fontName,
          }),
          new TextRun({
            text: " Bajo Mallete.",
            size: 22,
            font: fontName,
          }),
        ],
      })
    );
  }

  // --- DESPACHO DESIERTO ---
  if (snapshot?.despachoDesierto) {
    children.push(
      new Paragraph({
        spacing: { before: 160, after: 40 },
        children: [
          new TextRun({
            text: "DESPACHO:",
            bold: true,
            underline: {},
            size: 22,
            font: fontName,
          }),
          new TextRun({
            text: " DESIERTO",
            size: 22,
            font: fontName,
          }),
        ],
      })
    );
  }

  // --- DOCUMENTOS GLP ---
  const documentosGlpList = Array.isArray(snapshot?.documentosGlp)
    ? snapshot.documentosGlp.filter(
        (doc) => doc && (doc.tipo || doc.referencia || doc.asunto)
      )
    : [];

  if (documentosGlpList.length > 0 && snapshot?.dispatchSettings?.documentsVisible !== false) {
    const docsTitle =
      String(snapshot?.dispatchSettings?.documentsTitle || "").trim() ||
      "DECRETOS Y RESOLUCIONES DE GLP";
    children.push(
      new Paragraph({
        spacing: { before: 160, after: 60 },
        children: [
          new TextRun({
            text: `${docsTitle}:`,
            bold: true,
            underline: {},
            size: 22,
            font: fontName,
          }),
        ],
      })
    );
    documentosGlpList.forEach((doc) => {
      const headerParts = [doc.tipo, doc.referencia].filter(Boolean).join(" — ");
      if (headerParts) {
        children.push(
          new Paragraph({
            indent: { left: 240 },
            spacing: { before: 40, after: 10 },
            children: [
              new TextRun({
                text: headerParts,
                bold: true,
                size: 22,
                font: fontName,
              }),
            ],
          })
        );
      }
      if (doc.asunto) {
        children.push(
          new Paragraph({
            indent: { left: 240 },
            spacing: { before: 0, after: 60 },
            children: [
              new TextRun({
                text: `Asunto: `,
                bold: true,
                size: 22,
                font: fontName,
              }),
              new TextRun({
                text: String(doc.asunto),
                size: 22,
                font: fontName,
              }),
            ],
          })
        );
      }
    });
  }

  // --- NORMATIVA, DISPOSICIONES Y ORDENAMIENTOS DE LA G∴L∴P∴ ---
  const normativaList = Array.isArray(snapshot?.documentosNormativa)
    ? snapshot.documentosNormativa.filter(
        (doc) => doc && (doc.tipo || doc.referencia || doc.asunto)
      )
    : [];

  if (normativaList.length > 0 && snapshot?.dispatchSettings?.normativaVisible !== false) {
    const normTitle =
      String(snapshot?.dispatchSettings?.normativaTitle || "").trim() ||
      "Normativa, Disposiciones y Ordenamientos de la G∴L∴P∴";
    children.push(
      new Paragraph({
        spacing: { before: 160, after: 60 },
        children: [
          new TextRun({
            text: `${normTitle}:`,
            bold: true,
            underline: {},
            size: 22,
            font: fontName,
          }),
        ],
      })
    );
    normativaList.forEach((doc) => {
      const headerParts = [doc.tipo, doc.referencia].filter(Boolean).join(" — ");
      if (headerParts) {
        children.push(
          new Paragraph({
            indent: { left: 240 },
            spacing: { before: 40, after: 10 },
            children: [
              new TextRun({
                text: headerParts,
                bold: true,
                size: 22,
                font: fontName,
              }),
            ],
          })
        );
      }
      if (doc.asunto) {
        children.push(
          new Paragraph({
            indent: { left: 240 },
            spacing: { before: 0, after: 60 },
            children: [
              new TextRun({
                text: "Asunto: ",
                bold: true,
                size: 22,
                font: fontName,
              }),
              new TextRun({
                text: String(doc.asunto),
                size: 22,
                font: fontName,
              }),
            ],
          })
        );
      }
    });
  }

  // --- AUTORIZACIONES, CESES Y QUITES ---
  const autorizacionesList = Array.isArray(snapshot?.documentosAutorizaciones)
    ? snapshot.documentosAutorizaciones.filter(
        (doc) => doc && (doc.tipo || doc.referencia || doc.asunto)
      )
    : [];

  if (
    autorizacionesList.length > 0 &&
    snapshot?.dispatchSettings?.autorizacionesVisible !== false
  ) {
    const authTitle =
      String(snapshot?.dispatchSettings?.autorizacionesTitle || "").trim() ||
      "Autorizaciones, Ceses y Quites";
    children.push(
      new Paragraph({
        spacing: { before: 160, after: 60 },
        children: [
          new TextRun({
            text: `${authTitle}:`,
            bold: true,
            underline: {},
            size: 22,
            font: fontName,
          }),
        ],
      })
    );
    autorizacionesList.forEach((doc) => {
      const headerParts = [doc.tipo, doc.referencia].filter(Boolean).join(" — ");
      if (headerParts) {
        children.push(
          new Paragraph({
            indent: { left: 240 },
            spacing: { before: 40, after: 10 },
            children: [
              new TextRun({
                text: headerParts,
                bold: true,
                size: 22,
                font: fontName,
              }),
            ],
          })
        );
      }
      if (doc.asunto) {
        children.push(
          new Paragraph({
            indent: { left: 240 },
            spacing: { before: 0, after: 60 },
            children: [
              new TextRun({
                text: "Asunto: ",
                bold: true,
                size: 22,
                font: fontName,
              }),
              new TextRun({
                text: String(doc.asunto),
                size: 22,
                font: fontName,
              }),
            ],
          })
        );
      }
    });
  }

  // --- PLANCHAS ---
  const planchasList = Array.isArray(snapshot?.planchas)
    ? snapshot.planchas.filter(
        (pl) => pl && (pl.sinNumero || pl.numero || pl.remitenteNombre || pl.contenido)
      )
    : [];

  if (planchasList.length > 0) {
    const plansTitle =
      String(snapshot?.dispatchSettings?.plansTitle || "").trim() || "PLANCHAS";
    children.push(
      new Paragraph({
        spacing: { before: 160, after: 60 },
        children: [
          new TextRun({
            text: `${plansTitle}:`,
            bold: true,
            underline: {},
            size: 22,
            font: fontName,
          }),
        ],
      })
    );
    planchasList.forEach((pl) => {
      const numLabel = pl.sinNumero ? "S/N" : String(pl.numero || "").trim() || "S/N";
      children.push(
        new Paragraph({
          indent: { left: 240 },
          spacing: { before: 40, after: 10 },
          children: [
            new TextRun({ text: "Número: ", bold: true, size: 22, font: fontName }),
            new TextRun({ text: numLabel, size: 22, font: fontName }),
          ],
        })
      );
      if (pl.remitenteNombre) {
        children.push(
          new Paragraph({
            indent: { left: 240 },
            spacing: { before: 0, after: 10 },
            children: [
              new TextRun({ text: "De: ", bold: true, size: 22, font: fontName }),
              new TextRun({ text: String(pl.remitenteNombre), size: 22, font: fontName }),
            ],
          })
        );
      }
      if (pl.contenido) {
        const lines = String(pl.contenido).split(/\r?\n/);
        lines.forEach((line, i) => {
          children.push(
            new Paragraph({
              indent: { left: 240 },
              spacing: { before: 0, after: i === lines.length - 1 ? 60 : 0 },
              children: i === 0
                ? [
                    new TextRun({ text: "Contenido: ", bold: true, size: 22, font: fontName }),
                    new TextRun({ text: line, size: 22, font: fontName }),
                  ]
                : [new TextRun({ text: line, size: 22, font: fontName })],
            })
          );
        });
      }
    });
  }

  // --- ORDEN DEL DÍA ---
  const ordenDelDiaItems = Array.isArray(snapshot?.ordenDelDia) ? snapshot.ordenDelDia : [];
  if (ordenDelDiaItems.length > 0) {
    children.push(
      new Paragraph({
        spacing: { before: 160, after: 60 },
        children: [
          new TextRun({
            text: "ORDEN DEL DÍA:",
            bold: true,
            size: 22,
          }),
        ],
      })
    );
    ordenDelDiaItems.forEach((item, idx) => {
      const textParts = [`${idx + 1}. ${item.title || "—"}`];
      if (item.detail) textParts.push(item.detail);
      children.push(
        new Paragraph({
          spacing: { after: item.contenido ? 20 : 60 },
          children: [new TextRun({ text: textParts.join(" — "), size: 22 })],
        })
      );
      if (item.contenido) {
        String(item.contenido)
          .split(/\r?\n/)
          .filter(Boolean)
          .forEach((line) => {
            children.push(
              new Paragraph({
                indent: { left: 360 },
                spacing: { after: 30 },
                children: [new TextRun({ text: line, size: 22 })],
              })
            );
          });
      }
      if (item.acuerdo) {
        children.push(
          new Paragraph({
            indent: { left: 360 },
            spacing: { before: 20, after: 20 },
            children: [new TextRun({ text: "ACUERDO:", bold: true, size: 22 })],
          })
        );
        String(item.acuerdo)
          .split(/\r?\n/)
          .filter(Boolean)
          .forEach((line) => {
            children.push(
              new Paragraph({
                indent: { left: 540 },
                spacing: { after: 30 },
                children: [new TextRun({ text: line, size: 22 })],
              })
            );
          });
      }
    });
  }

  // --- CIRCULACIÓN DE LOS SACOS ---
  const sc = snapshot?.sackCirculation;
  const formatAmount = (val) => {
    const num = Number(String(val ?? "").replace(",", "."));
    return Number.isFinite(num) ? `S/ ${num.toFixed(2)}` : "";
  };
  if (sc && (sc.beneficenciaChecked || sc.proSackChecked)) {
    const scTitle =
      String(snapshot?.sackCirculationTitle || "").trim() ||
      "CIRCULACIÓN DE LOS SACOS";
    children.push(
      new Paragraph({
        spacing: { before: 160, after: 60 },
        children: [
          new TextRun({
            text: `${scTitle}:`,
            bold: true,
            underline: {},
            size: 22,
            font: fontName,
          }),
        ],
      })
    );
    if (sc.beneficenciaChecked) {
      const amt = formatAmount(sc.beneficenciaAmount);
      children.push(
        new Paragraph({
          indent: { left: 240 },
          spacing: { before: 20, after: 20 },
          children: [
            new TextRun({
              text: amt ? `Beneficencia: ${amt}` : "Beneficencia",
              size: 22,
              font: fontName,
            }),
          ],
        })
      );
    }
    if (sc.proSackChecked) {
      const proLabel = String(snapshot?.proSackLabel || "").trim() || "Logia";
      const amt = formatAmount(sc.proSackAmount);
      children.push(
        new Paragraph({
          indent: { left: 240 },
          spacing: { before: 20, after: 40 },
          children: [
            new TextRun({
              text: amt ? `${proLabel}: ${amt}` : proLabel,
              size: 22,
              font: fontName,
            }),
          ],
        })
      );
    }
  }

  // --- CONCLUSIONES ---
  if (snapshot?.conclusion === "unanimidad" || snapshot?.conclusion === "mayoria") {
    const conclText =
      snapshot.conclusion === "unanimidad"
        ? " Por Unanimidad."
        : " Por Mayoría.";
    children.push(
      new Paragraph({
        spacing: { before: 160, after: 40 },
        children: [
          new TextRun({
            text: "CONCLUSIONES:",
            bold: true,
            underline: {},
            size: 22,
            font: fontName,
          }),
          new TextRun({
            text: conclText,
            size: 22,
            font: fontName,
          }),
        ],
      })
    );
  }

  const footers = {};
  if (buffers && buffers.footerBuffer) {
    footers.default = new Footer({
      children: [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new ImageRun({
              data: buffers.footerBuffer,
              transformation: { width: 90, height: 90 },
            }),
          ],
        }),
      ],
    });
  }

  return new Document({
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: {
              top: 850,
              right: 1134,
              bottom: 1400,
              left: 1134,
            },
          },
        },
        footers,
        children,
      },
    ],
  });
}
