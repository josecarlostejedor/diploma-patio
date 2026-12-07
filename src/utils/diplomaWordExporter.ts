import {
  AlignmentType,
  BorderStyle,
  Document,
  HorizontalPositionRelativeFrom,
  ImageRun,
  Packer,
  PageOrientation,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  TextWrappingType,
  VerticalAlign,
  VerticalPositionRelativeFrom,
  WidthType,
} from 'docx';
import {
  CompetitionType,
  DiplomaConfig,
  ParticipantEntry,
} from '../types/tournament';
import {
  COMPETITIONS,
  drawDiplomaBackgroundToCanvas,
  resolveGenericCustomText,
} from './diplomaRenderer';

interface WordMarginSpec {
  top: `${number}cm`;
  bottom: `${number}cm`;
  left: `${number}cm`;
  right: `${number}cm`;
  signatureSpacerPercent: number;
}

const WORD_MARGINS: Record<CompetitionType, WordMarginSpec> = {
  ajedrez: {
    top: '1.5cm',
    bottom: '2.2cm',
    left: '6.4cm',
    right: '2.0cm',
    signatureSpacerPercent: 0,
  },
  futbol_sala: {
    top: '1.6cm',
    bottom: '2.0cm',
    left: '7.1cm',
    right: '7.5cm',
    signatureSpacerPercent: 0,
  },
  tenis_mesa: {
    top: '1.7cm',
    bottom: '2.2cm',
    left: '9.2cm',
    right: '2.0cm',
    signatureSpacerPercent: 0,
  },
  generico: {
    top: '1.8cm',
    bottom: '2.0cm',
    left: '2.9cm',
    right: '2.9cm',
    signatureSpacerPercent: 24,
  },
};

const NO_BORDER = {
  style: BorderStyle.NONE,
  size: 0,
  color: 'FFFFFF',
};

const NO_CELL_BORDERS = {
  top: NO_BORDER,
  bottom: NO_BORDER,
  left: NO_BORDER,
  right: NO_BORDER,
};

async function fetchImageAsUint8Array(
  competition: CompetitionType,
  url: string
): Promise<Uint8Array> {
  if (competition === 'generico') {
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 1200;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      await drawDiplomaBackgroundToCanvas(ctx, 'generico', 1600, 1200);
      const jpgBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.94)
      );
      if (jpgBlob) {
        return new Uint8Array(await jpgBlob.arrayBuffer());
      }
    }
  }

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`No se pudo cargar la imagen de fondo (${res.status}).`);
  }
  const buffer = await res.arrayBuffer();
  return new Uint8Array(buffer);
}

async function prepareLogoForWord(
  dataUrl: string,
  maxWidthPx: number,
  maxHeightPx: number
): Promise<{ data: Uint8Array; width: number; height: number } | null> {
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('No se pudo leer el logotipo'));
      el.src = dataUrl;
    });

    const scale = Math.min(maxWidthPx / img.width, maxHeightPx / img.height);
    const drawW = Math.max(24, Math.round(img.width * scale));
    const drawH = Math.max(24, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);

    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png')
    );
    if (!pngBlob) return null;

    return {
      data: new Uint8Array(await pngBlob.arrayBuffer()),
      width: drawW,
      height: drawH,
    };
  } catch {
    return null;
  }
}

function buildDiplomaSection(
  config: DiplomaConfig,
  participant: ParticipantEntry,
  bgBytes: Uint8Array,
  logoAsset: { data: Uint8Array; width: number; height: number } | null
) {
  const comp = COMPETITIONS[config.competition];
  const margin = WORD_MARGINS[config.competition];
  const accentHex = comp.accentColor.replace('#', '');
  const titleHex = comp.titleColor.replace('#', '');

  const backgroundAnchorParagraph = new Paragraph({
    spacing: { before: 0, after: 0, line: 20 },
    children: [
      new ImageRun({
        type: 'jpg',
        data: bgBytes,
        transformation: {
          width: 1122,
          height: 794,
        },
        floating: {
          horizontalPosition: {
            relative: HorizontalPositionRelativeFrom.PAGE,
            offset: 0,
          },
          verticalPosition: {
            relative: VerticalPositionRelativeFrom.PAGE,
            offset: 0,
          },
          behindDocument: true,
          allowOverlap: true,
          wrap: {
            type: TextWrappingType.NONE,
          },
        },
      }),
    ],
  });

  const isGeneric = config.competition === 'generico';
  const genericActivityName =
    (config.genericActivity || '').trim() || 'Actividad Educativa';
  const showGenericRank = Boolean(config.genericIncludeRank);

  // Cabecera: título institucional a la izquierda y logotipo del IES a la derecha
  const headerTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      ...NO_CELL_BORDERS,
      insideHorizontal: NO_BORDER,
      insideVertical: NO_BORDER,
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: logoAsset ? 78 : 100, type: WidthType.PERCENTAGE },
            borders: NO_CELL_BORDERS,
            verticalAlign: VerticalAlign.CENTER,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 0, after: 30 },
                children: [
                  new TextRun({
                    text: config.institutionName.toUpperCase(),
                    bold: true,
                    size: 22, // 11 pt
                    color: '334155',
                    font: 'Calibri',
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 0, after: 20 },
                children: [
                  new TextRun({
                    text: isGeneric
                      ? `PARTICIPACIÓN EN ${genericActivityName.toUpperCase()}`
                      : `COMPETICIÓN DE ${comp.label.toUpperCase()}`,
                    bold: true,
                    size: isGeneric ? 30 : 34,
                    color: titleHex,
                    font: 'Calibri',
                  }),
                ],
              }),
              ...(!isGeneric && config.eventSubtitle.trim()
                ? [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      spacing: { before: 0, after: 0 },
                      children: [
                        new TextRun({
                          text: config.eventSubtitle.trim(),
                          size: 19, // 9.5 pt
                          color: '475569',
                          font: 'Calibri',
                        }),
                      ],
                    }),
                  ]
                : []),
            ],
          }),
          ...(logoAsset
            ? [
                new TableCell({
                  width: { size: 22, type: WidthType.PERCENTAGE },
                  borders: NO_CELL_BORDERS,
                  verticalAlign: VerticalAlign.CENTER,
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.RIGHT,
                      spacing: { before: 0, after: 0 },
                      children: [
                        new ImageRun({
                          type: 'png',
                          data: logoAsset.data,
                          transformation: {
                            width: logoAsset.width,
                            height: logoAsset.height,
                          },
                        }),
                      ],
                    }),
                  ],
                }),
              ]
            : []),
        ],
      }),
    ],
  });

  const sigColWidth =
    margin.signatureSpacerPercent > 0
      ? Math.floor((100 - margin.signatureSpacerPercent) / 2)
      : 50;

  const leftSignatureCell = new TableCell({
    width: { size: sigColWidth, type: WidthType.PERCENTAGE },
    borders: NO_CELL_BORDERS,
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 200, after: 40 },
        children: [
          new TextRun({
            text: '____________________________',
            color: '64748B',
            size: 18,
            font: 'Calibri',
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({
            text: config.signerLeft.trim() || 'Dpto. de Educación Física',
            size: 19,
            color: '334155',
            font: 'Calibri',
          }),
        ],
      }),
    ],
  });

  const rightSignatureCell = new TableCell({
    width: { size: sigColWidth, type: WidthType.PERCENTAGE },
    borders: NO_CELL_BORDERS,
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 200, after: 40 },
        children: [
          new TextRun({
            text: '____________________________',
            color: '64748B',
            size: 18,
            font: 'Calibri',
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({
            text: config.signerRight.trim() || 'Dirección del Centro',
            size: 19,
            color: '334155',
            font: 'Calibri',
          }),
        ],
      }),
    ],
  });

  const signatureCells: TableCell[] = [leftSignatureCell];
  if (margin.signatureSpacerPercent > 0) {
    signatureCells.push(
      new TableCell({
        width: { size: margin.signatureSpacerPercent, type: WidthType.PERCENTAGE },
        borders: NO_CELL_BORDERS,
        children: [new Paragraph({ children: [] })],
      })
    );
  }
  signatureCells.push(rightSignatureCell);

  const signaturesTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      ...NO_CELL_BORDERS,
      insideHorizontal: NO_BORDER,
      insideVertical: NO_BORDER,
    },
    rows: [new TableRow({ children: signatureCells })],
  });

  return {
    properties: {
      page: {
        size: {
          // docx intercambia width/height internamente cuando orientation === LANDSCAPE
          width: '210mm' as const,
          height: '297mm' as const,
          orientation: PageOrientation.LANDSCAPE,
        },
        margin: {
          top: margin.top,
          bottom: margin.bottom,
          left: margin.left,
          right: margin.right,
        },
      },
    },
    children: [
      backgroundAnchorParagraph,
      headerTable,
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 40, after: 260 },
        children: [
          new TextRun({
            text: '────────────────────────────────────',
            size: 14,
            color: accentHex,
            font: 'Calibri',
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 80, after: 140 },
        children: [
          new TextRun({
            text: 'DIPLOMA',
            bold: true,
            size: 64, // 32 pt
            color: accentHex,
            font: 'Georgia',
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 40, after: 120 },
        children: [
          new TextRun({
            text: isGeneric
              ? 'Otorgado por su participación en la actividad a:'
              : 'Otorgado por participar en el campeonato a:',
            size: 26, // 13 pt
            color: '334155',
            font: 'Calibri',
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 40, after: 40 },
        children: [
          new TextRun({
            text: participant.name,
            bold: true,
            size: 52, // 26 pt
            color: '0F172A',
            font: 'Calibri',
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 20, after: 160 },
        children: [
          new TextRun({
            text: '──────────────────────────────────────────',
            size: 12,
            color: isGeneric ? 'B8862D' : '94A3B8',
            font: 'Calibri',
          }),
        ],
      }),
      ...(!isGeneric || showGenericRank
        ? [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { before: 40, after: 160 },
              children: [
                new TextRun({
                  text: `${participant.rankLabel} PUESTO`,
                  bold: true,
                  size: 32, // 16 pt
                  color: accentHex,
                  font: 'Calibri',
                }),
              ],
            }),
          ]
        : []),
      // Texto oficial en Calibri 14 pt (size: 28 en half-points)
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 40, after: 140, line: 290 },
        children: isGeneric
          ? (config.genericCustomText || '').trim().length > 0
            ? [
                new TextRun({
                  text: resolveGenericCustomText(
                    (config.genericCustomText || '').trim(),
                    genericActivityName,
                    config.institutionName.trim() || 'IES Lucía de Medrano',
                    participant.rankLabel
                  ),
                  size: 28,
                  color: '1E293B',
                  font: 'Calibri',
                }),
              ]
            : [
                new TextRun({
                  text: 'Por su destacada participación, implicación y espíritu de colaboración en ',
                  size: 28,
                  color: '1E293B',
                  font: 'Calibri',
                }),
                new TextRun({
                  text: `"${genericActivityName}"`,
                  bold: true,
                  size: 28,
                  color: titleHex,
                  font: 'Calibri',
                }),
                ...(showGenericRank
                  ? [
                      new TextRun({
                        text: ', obteniendo el ',
                        size: 28,
                        color: '1E293B',
                        font: 'Calibri',
                      }),
                      new TextRun({
                        text: `${participant.rankLabel} puesto`,
                        bold: true,
                        size: 28,
                        color: accentHex,
                        font: 'Calibri',
                      }),
                    ]
                  : []),
                new TextRun({
                  text: `, actividad organizada por el ${
                    config.institutionName.trim() || 'IES Lucía de Medrano'
                  } para fomentar la convivencia, la creatividad y la vida activa en el centro educativo.`,
                  size: 28,
                  color: '1E293B',
                  font: 'Calibri',
                }),
              ]
          : [
              new TextRun({
                text: 'Por su destacada participación y deportividad, obteniendo el ',
                size: 28, // Calibri 14
                color: '1E293B',
                font: 'Calibri',
              }),
              new TextRun({
                text: `${participant.rankLabel} puesto`,
                bold: true,
                size: 28, // Calibri 14
                color: accentHex,
                font: 'Calibri',
              }),
              new TextRun({
                text: ' en los Recreos Activos que el Departamento de Educación Física del IES Lucía de Medrano organiza a través de su proyecto educativo ',
                size: 28, // Calibri 14
                color: '1E293B',
                font: 'Calibri',
              }),
              new TextRun({
                text: '"PATIO: Pausa Activa para Todos, Inclusiva y Organizada"',
                bold: true,
                size: 28, // Calibri 14
                color: '0F172A',
                font: 'Calibri',
              }),
              new TextRun({
                text: ' para incentivar el ocio activo y saludable en los momentos de pausa académica.',
                size: 28, // Calibri 14
                color: '1E293B',
                font: 'Calibri',
              }),
            ],
      }),
      ...(config.dateText.trim()
        ? [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { before: 80, after: 220 },
              children: [
                new TextRun({
                  text: config.dateText.trim(),
                  size: 22, // 11 pt
                  color: '334155',
                  font: 'Calibri',
                }),
              ],
            }),
          ]
        : []),
      signaturesTable,
    ],
  };
}

function triggerDocxDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

/**
 * Genera un archivo Word editable (.docx) con uno o hasta los seis primeros
 * diplomas (1 diploma por página apaisada).
 */
export async function downloadDiplomasAsWord(
  config: DiplomaConfig,
  participants: ParticipantEntry[],
  fileNameSuffix: string
): Promise<void> {
  const topSixOnly = participants.slice(0, 6);
  if (topSixOnly.length === 0) return;

  const comp = COMPETITIONS[config.competition];
  const bgBytes = await fetchImageAsUint8Array(
    config.competition,
    comp.backgroundUrl
  );
  const logoAsset = config.logoDataUrl
    ? await prepareLogoForWord(config.logoDataUrl, 105, 82)
    : null;

  const sections = topSixOnly.map((participant) =>
    buildDiplomaSection(config, participant, bgBytes, logoAsset)
  );

  const doc = new Document({
    title: `Diplomas PATIO ${comp.label} - ${config.institutionName}`,
    creator: config.institutionName,
    sections,
  });

  const blob = await Packer.toBlob(doc);
  triggerDocxDownload(blob, `diploma_${config.competition}_${fileNameSuffix}.docx`);
}
