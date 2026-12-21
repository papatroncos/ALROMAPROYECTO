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

  const paragraphs = String(snapshot.apertura || "").split(/\r?\n\r?\n+/);
  paragraphs.forEach((paraText, index) => {
    const runs = [];
    if (index === 0) {
      runs.push(
        new TextRun({
          text: "APERTURA:",
          bold: true,
          underline: {},
          size: 24,
          font: fontName,
        }),
        new TextRun({
          text: " " + paraText,
          size: 24,
          font: fontName,
        })
      );
    } else {
      runs.push(
        new TextRun({
          text: paraText,
          size: 24,
          font: fontName,
        })
      );
    }

    children.push(
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: { after: index === paragraphs.length - 1 ? 240 : 120, line: 320 },
        children: runs,
      })
    );
  });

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

  const trazadosList = Array.isArray(data.trazadosAnteriores)
    ? data.trazadosAnteriores.filter(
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

  if (data.bajoMallete) {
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
