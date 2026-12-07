import {
  CompetitionOption,
  CompetitionType,
  DiplomaConfig,
  ParticipantEntry,
} from '../types/tournament';

export const COMPETITIONS: Record<CompetitionType, CompetitionOption> = {
  ajedrez: {
    id: 'ajedrez',
    code: 'A',
    label: 'Ajedrez',
    backgroundUrl: '/src/assets/images/diploma_bg_ajedrez_1796643344441.jpg',
    accentColor: '#1E3A5F',
    titleColor: '#0F172A',
  },
  futbol_sala: {
    id: 'futbol_sala',
    code: 'B',
    label: 'Fútbol-Sala',
    backgroundUrl: '/src/assets/images/diploma_bg_futbol_sala_v2_1796645564470.jpg',
    accentColor: '#1E3A8A',
    titleColor: '#0F172A',
  },
  tenis_mesa: {
    id: 'tenis_mesa',
    code: 'C',
    label: 'Tenis de Mesa',
    backgroundUrl: '/src/assets/images/diploma_bg_tenis_mesa_1796643346307.jpg',
    accentColor: '#991B1B',
    titleColor: '#14532D',
  },
  generico: {
    id: 'generico',
    code: 'D',
    label: 'Diploma Genérico',
    backgroundUrl: '/assets/aistudio/diplomagenerico_bcd394b6.png',
    accentColor: '#9A6B16',
    titleColor: '#3B2814',
  },
};

export const GENERIC_DEFAULT_TEXT_TEMPLATE =
  'Por su destacada participación, implicación y espíritu de colaboración en "{actividad}", actividad organizada por el {centro} para fomentar la convivencia, la creatividad y la vida activa en el centro educativo.';

export function resolveGenericCustomText(
  template: string,
  activityName: string,
  institutionName: string,
  rankLabel: string
): string {
  return template
    .replace(/\{actividad\}/gi, activityName)
    .replace(/\{centro\}/gi, institutionName)
    .replace(/\{puesto\}/gi, `${rankLabel} puesto`)
    .trim();
}

export function buildOfficialCitationText(participant: ParticipantEntry): string {
  return (
    `Por su destacada participación y deportividad, obteniendo el ${participant.rankLabel} puesto ` +
    `en los Recreos Activos que el Departamento de Educación Física del IES Lucía de Medrano ` +
    `organiza a través de su proyecto educativo "PATIO: Pausa Activa para Todos, Inclusiva y Organizada" ` +
    `para incentivar el ocio activo y saludable en los momentos de pausa académica.`
  );
}

interface RichSpan {
  text: string;
  bold?: boolean;
  color?: string;
}

interface DiplomaLayoutSpec {
  logoRightX: number;
  logoTopY: number;
  logoMaxW: number;
  logoMaxH: number;
  headerCenterX: number;
  headerMaxW: number;
  bodyCenterX: number;
  bodyMaxW: number;
  yInstitution: number;
  yCompetition: number;
  ySubtitle: number;
  yDivider: number;
  yDiplomaTitle: number;
  yGrantedTo: number;
  yParticipantName: number;
  yNameUnderline: number;
  yRank: number;
  yMerit: number;
  yDate: number;
  ySignatureLine: number;
  leftSigCenterX: number;
  rightSigCenterX: number;
  sigLineHalfWidth: number;
}

const LAYOUT_SPECS: Record<CompetitionType, DiplomaLayoutSpec> = {
  ajedrez: {
    logoRightX: 1480,
    logoTopY: 82,
    logoMaxW: 150,
    logoMaxH: 110,
    headerCenterX: 835,
    headerMaxW: 800,
    bodyCenterX: 830,
    bodyMaxW: 1040,
    yInstitution: 112,
    yCompetition: 164,
    ySubtitle: 204,
    yDivider: 236,
    yDiplomaTitle: 334,
    yGrantedTo: 390,
    yParticipantName: 466,
    yNameUnderline: 496,
    yRank: 554,
    yMerit: 616,
    yDate: 816,
    ySignatureLine: 930,
    leftSigCenterX: 560,
    rightSigCenterX: 1100,
    sigLineHalfWidth: 155,
  },
  futbol_sala: {
    logoRightX: 1440,
    logoTopY: 85,
    logoMaxW: 145,
    logoMaxH: 100,
    headerCenterX: 790,
    headerMaxW: 790,
    bodyCenterX: 790,
    bodyMaxW: 840,
    yInstitution: 110,
    yCompetition: 162,
    ySubtitle: 202,
    yDivider: 234,
    yDiplomaTitle: 326,
    yGrantedTo: 380,
    yParticipantName: 454,
    yNameUnderline: 484,
    yRank: 540,
    yMerit: 598,
    yDate: 840,
    ySignatureLine: 958,
    leftSigCenterX: 575,
    rightSigCenterX: 1005,
    sigLineHalfWidth: 145,
  },
  tenis_mesa: {
    logoRightX: 1465,
    logoTopY: 102,
    logoMaxW: 145,
    logoMaxH: 104,
    headerCenterX: 935,
    headerMaxW: 680,
    bodyCenterX: 985,
    bodyMaxW: 880,
    yInstitution: 136,
    yCompetition: 186,
    ySubtitle: 226,
    yDivider: 256,
    yDiplomaTitle: 344,
    yGrantedTo: 396,
    yParticipantName: 468,
    yNameUnderline: 496,
    yRank: 550,
    yMerit: 602,
    yDate: 838,
    ySignatureLine: 928,
    leftSigCenterX: 775,
    rightSigCenterX: 1185,
    sigLineHalfWidth: 140,
  },
  generico: {
    logoRightX: 1420,
    logoTopY: 112,
    logoMaxW: 138,
    logoMaxH: 98,
    headerCenterX: 800,
    headerMaxW: 940,
    bodyCenterX: 800,
    bodyMaxW: 1080,
    yInstitution: 150,
    yCompetition: 206,
    ySubtitle: 228,
    yDivider: 246,
    yDiplomaTitle: 346,
    yGrantedTo: 400,
    yParticipantName: 474,
    yNameUnderline: 504,
    yRank: 556,
    yMerit: 604,
    yDate: 766,
    ySignatureLine: 912,
    leftSigCenterX: 430,
    rightSigCenterX: 1170,
    sigLineHalfWidth: 145,
  },
};

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`No se pudo cargar la imagen: ${src}`));
    img.src = src;
  });
}

function paintSoftParchmentPatch(
  ctx: CanvasRenderingContext2D,
  color: string,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 24);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillRect(x + 8, y + 8, w - 16, h - 16);
  ctx.restore();
}

/**
 * Dibuja el fondo de la competición en un lienzo de 1600x1200.
 * Para "generico", conserva intactos el marco dorado ornamental y el sello central
 * inferior del pergamino subido, cubriendo suavemente el texto de muestra interior.
 */
export async function drawDiplomaBackgroundToCanvas(
  ctx: CanvasRenderingContext2D,
  competition: CompetitionType,
  width = 1600,
  height = 1200
): Promise<void> {
  const comp = COMPETITIONS[competition];
  try {
    const bgImg = await loadImage(comp.backgroundUrl);
    ctx.drawImage(bgImg, 0, 0, width, height);

    if (competition === 'generico') {
      // Muestrear un punto limpio del pergamino (zona lateral media sin texto ni adornos)
      let parchmentColor = '#F7F3EA';
      try {
        const sampleX = Math.round(width * 0.13);
        const sampleY = Math.round(height * 0.5);
        const px = ctx.getImageData(sampleX, sampleY, 1, 1).data;
        if (px[3] > 200) {
          parchmentColor = `rgb(${px[0]}, ${px[1]}, ${px[2]})`;
        }
      } catch {
        parchmentColor = '#F7F3EA';
      }

      // Zona central de texto (respeta marco superior y sello dorado inferior)
      paintSoftParchmentPatch(ctx, parchmentColor, 185, 132, 1230, 658);
      // Zona de firma izquierda (respeta florituras izquierdas y sello central)
      paintSoftParchmentPatch(ctx, parchmentColor, 225, 810, 395, 225);
      // Zona de firma derecha (respeta sello central y florituras derechas)
      paintSoftParchmentPatch(ctx, parchmentColor, 980, 810, 395, 225);
    }
  } catch {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, width, height);
  }
}

function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  weight: number,
  initialSize: number,
  minSize: number,
  family: string
) {
  let size = initialSize;
  ctx.font = `${weight} ${size}px ${family}`;
  while (ctx.measureText(text).width > maxWidth && size > minSize) {
    size -= 2;
    ctx.font = `${weight} ${size}px ${family}`;
  }
  ctx.fillText(text, x, y);
}

/**
 * Envuelve y centra un párrafo compuesto por fragmentos normales y en negrita
 * para destacar el puesto y el proyecto PATIO manteniendo máxima legibilidad al imprimir.
 */
function drawRichWrappedCenteredText(
  ctx: CanvasRenderingContext2D,
  spans: RichSpan[],
  centerX: number,
  startY: number,
  maxWidth: number,
  lineHeight: number,
  fontSize: number,
  fontFamily: string,
  defaultColor: string
) {
  interface WordToken {
    text: string;
    bold: boolean;
    color: string;
    width: number;
  }

  const tokens: WordToken[] = [];
  for (const span of spans) {
    const weight = span.bold ? 700 : 500;
    ctx.font = `${weight} ${fontSize}px ${fontFamily}`;
    const parts = span.text.split(/(\s+)/);
    for (const part of parts) {
      if (!part) continue;
      tokens.push({
        text: part,
        bold: Boolean(span.bold),
        color: span.color || defaultColor,
        width: ctx.measureText(part).width,
      });
    }
  }

  const lines: WordToken[][] = [];
  let currentLine: WordToken[] = [];
  let currentWidth = 0;

  for (const token of tokens) {
    const isSpace = /^\s+$/.test(token.text);
    if (isSpace && currentLine.length === 0) continue;

    if (!isSpace && currentWidth + token.width > maxWidth && currentLine.length > 0) {
      // Quitar espacio final antes de saltar de línea
      while (
        currentLine.length > 0 &&
        /^\s+$/.test(currentLine[currentLine.length - 1].text)
      ) {
        currentLine.pop();
      }
      lines.push(currentLine);
      currentLine = [token];
      currentWidth = token.width;
    } else {
      currentLine.push(token);
      currentWidth += token.width;
    }
  }

  if (currentLine.length > 0) {
    while (
      currentLine.length > 0 &&
      /^\s+$/.test(currentLine[currentLine.length - 1].text)
    ) {
      currentLine.pop();
    }
    if (currentLine.length > 0) lines.push(currentLine);
  }

  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';

  lines.forEach((line, lineIdx) => {
    const totalLineWidth = line.reduce((sum, t) => sum + t.width, 0);
    let cursorX = centerX - totalLineWidth / 2;
    const y = startY + lineIdx * lineHeight;

    for (const token of line) {
      const weight = token.bold ? 700 : 500;
      ctx.font = `${weight} ${fontSize}px ${fontFamily}`;
      ctx.fillStyle = token.color;
      ctx.fillText(token.text, cursorX, y);
      cursorX += token.width;
    }
  });

  ctx.textAlign = prevAlign;
}

/**
 * Renderiza un diploma de alta resolución (1600x1200, proporción 4:3)
 * con tipografías ampliadas para impresión nítida en A4 apaisado.
 */
export async function renderDiplomaToCanvas(
  canvas: HTMLCanvasElement,
  config: DiplomaConfig,
  participant: ParticipantEntry
): Promise<void> {
  const WIDTH = 1600;
  const HEIGHT = 1200;
  canvas.width = WIDTH;
  canvas.height = HEIGHT;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo inicializar el lienzo del diploma.');

  const comp = COMPETITIONS[config.competition];
  const layout = LAYOUT_SPECS[config.competition];

  // 1. Fondo de la competición (en genérico limpia texto de muestra respetando orla y sello)
  await drawDiplomaBackgroundToCanvas(ctx, config.competition, WIDTH, HEIGHT);

  // 2. Logotipo del IES Lucía de Medrano dentro del marco
  if (config.logoDataUrl) {
    try {
      const logoImg = await loadImage(config.logoDataUrl);
      const scale = Math.min(
        layout.logoMaxW / logoImg.width,
        layout.logoMaxH / logoImg.height
      );
      const drawW = logoImg.width * scale;
      const drawH = logoImg.height * scale;
      ctx.drawImage(logoImg, layout.logoRightX - drawW, layout.logoTopY, drawW, drawH);
    } catch {
      // Continuar si el logotipo no pudo decodificarse
    }
  }

  ctx.textAlign = 'center';

  const isGeneric = config.competition === 'generico';
  const genericActivityName =
    (config.genericActivity || '').trim() || 'Actividad Educativa';
  const showGenericRank = Boolean(config.genericIncludeRank);

  // 3. Cabecera institucional y título de competición o participación genérica
  ctx.fillStyle = '#1E293B';
  drawFittedText(
    ctx,
    config.institutionName.toUpperCase(),
    layout.headerCenterX,
    layout.yInstitution,
    layout.headerMaxW,
    700,
    27,
    20,
    '"Plus Jakarta Sans", Arial, sans-serif'
  );

  ctx.fillStyle = comp.titleColor;
  drawFittedText(
    ctx,
    isGeneric
      ? `PARTICIPACIÓN EN ${genericActivityName.toUpperCase()}`
      : `COMPETICIÓN DE ${comp.label.toUpperCase()}`,
    layout.headerCenterX,
    layout.yCompetition,
    layout.headerMaxW,
    700,
    isGeneric ? 36 : 42,
    22,
    '"Plus Jakarta Sans", Arial, sans-serif'
  );

  if (!isGeneric && config.eventSubtitle.trim()) {
    ctx.fillStyle = '#334155';
    drawFittedText(
      ctx,
      config.eventSubtitle.trim(),
      layout.headerCenterX,
      layout.ySubtitle,
      layout.headerMaxW,
      500,
      23,
      17,
      '"DM Sans", Arial, sans-serif'
    );
  }

  ctx.strokeStyle = comp.accentColor;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(layout.headerCenterX - 210, layout.yDivider);
  ctx.lineTo(layout.headerCenterX + 210, layout.yDivider);
  ctx.stroke();

  // 4. Título principal y destinatario
  ctx.fillStyle = comp.accentColor;
  ctx.font = isGeneric
    ? '700 68px Georgia, "Times New Roman", serif'
    : '700 70px "Plus Jakarta Sans", Georgia, serif';
  ctx.fillText('DIPLOMA', layout.bodyCenterX, layout.yDiplomaTitle);

  ctx.fillStyle = '#334155';
  ctx.font = '500 27px "DM Sans", Arial, sans-serif';
  ctx.fillText(
    isGeneric
      ? 'Otorgado por su participación en la actividad a:'
      : 'Otorgado por participar en el campeonato a:',
    layout.bodyCenterX,
    layout.yGrantedTo
  );

  ctx.fillStyle = '#0F172A';
  drawFittedText(
    ctx,
    participant.name,
    layout.bodyCenterX,
    layout.yParticipantName,
    layout.bodyMaxW - 40,
    700,
    60,
    32,
    isGeneric ? 'Georgia, "Plus Jakarta Sans", serif' : '"Plus Jakarta Sans", Arial, sans-serif'
  );

  ctx.strokeStyle = isGeneric ? '#B8862D' : '#94A3B8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(layout.bodyCenterX - 280, layout.yNameUnderline);
  ctx.lineTo(layout.bodyCenterX + 280, layout.yNameUnderline);
  ctx.stroke();

  // 5. Puesto destacado en la clasificación (en genérico es opcional)
  if (!isGeneric || showGenericRank) {
    ctx.fillStyle = comp.accentColor;
    drawFittedText(
      ctx,
      `${participant.rankLabel} PUESTO`,
      layout.bodyCenterX,
      layout.yRank,
      layout.bodyMaxW - 40,
      700,
      36,
      24,
      '"Plus Jakarta Sans", Arial, sans-serif'
    );
  }

  // 6. Texto oficial ampliado (~14.5 pt en impresión A4) con contraste alto y negritas selectivas
  const customGenericBody = (config.genericCustomText || '').trim();
  const citationSpans: RichSpan[] = isGeneric
    ? customGenericBody.length > 0
      ? [
          {
            text: resolveGenericCustomText(
              customGenericBody,
              genericActivityName,
              config.institutionName.trim() || 'IES Lucía de Medrano',
              participant.rankLabel
            ),
          },
        ]
      : [
          { text: 'Por su destacada participación, implicación y espíritu de colaboración en ' },
          {
            text: `"${genericActivityName}"`,
            bold: true,
            color: comp.titleColor,
          },
          ...(showGenericRank
            ? [
                { text: ', obteniendo el ' },
                {
                  text: `${participant.rankLabel} puesto`,
                  bold: true,
                  color: comp.accentColor,
                },
              ]
            : []),
          {
            text: `, actividad organizada por el ${
              config.institutionName.trim() || 'IES Lucía de Medrano'
            } para fomentar la convivencia, la creatividad y la vida activa en el centro educativo.`,
          },
        ]
    : [
        { text: 'Por su destacada participación y deportividad, obteniendo el ' },
        { text: `${participant.rankLabel} puesto`, bold: true, color: comp.accentColor },
        {
          text: ' en los Recreos Activos que el Departamento de Educación Física del IES Lucía de Medrano organiza a través de su proyecto educativo ',
        },
        {
          text: '"PATIO: Pausa Activa para Todos, Inclusiva y Organizada"',
          bold: true,
          color: '#0F172A',
        },
        { text: ' para incentivar el ocio activo y saludable en los momentos de pausa académica.' },
      ];

  drawRichWrappedCenteredText(
    ctx,
    citationSpans,
    layout.bodyCenterX,
    isGeneric && !showGenericRank ? layout.yMerit - 28 : layout.yMerit,
    layout.bodyMaxW,
    42,
    28,
    'Calibri, "DM Sans", Arial, sans-serif',
    '#1E293B'
  );

  // 7. Fecha
  if (config.dateText.trim()) {
    ctx.fillStyle = '#334155';
    ctx.font = '500 24px "DM Sans", Arial, sans-serif';
    ctx.fillText(config.dateText.trim(), layout.bodyCenterX, layout.yDate);
  }

  // 8. Firmas
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.8;

  if (config.signerLeft.trim()) {
    ctx.beginPath();
    ctx.moveTo(layout.leftSigCenterX - layout.sigLineHalfWidth, layout.ySignatureLine);
    ctx.lineTo(layout.leftSigCenterX + layout.sigLineHalfWidth, layout.ySignatureLine);
    ctx.stroke();
    ctx.fillStyle = '#1E293B';
    ctx.font = '500 23px "DM Sans", Arial, sans-serif';
    ctx.fillText(
      config.signerLeft.trim(),
      layout.leftSigCenterX,
      layout.ySignatureLine + 32
    );
  }

  if (config.signerRight.trim()) {
    ctx.beginPath();
    ctx.moveTo(layout.rightSigCenterX - layout.sigLineHalfWidth, layout.ySignatureLine);
    ctx.lineTo(layout.rightSigCenterX + layout.sigLineHalfWidth, layout.ySignatureLine);
    ctx.stroke();
    ctx.fillStyle = '#1E293B';
    ctx.font = '500 23px "DM Sans", Arial, sans-serif';
    ctx.fillText(
      config.signerRight.trim(),
      layout.rightSigCenterX,
      layout.ySignatureLine + 32
    );
  }
}

/**
 * Descarga un diploma individual como PNG de alta resolución.
 */
export async function downloadSingleDiplomaPng(
  config: DiplomaConfig,
  participant: ParticipantEntry
): Promise<void> {
  const offscreen = document.createElement('canvas');
  await renderDiplomaToCanvas(offscreen, config, participant);

  const safeName = participant.name
    .toLowerCase()
    .replace(/[^a-z0-9áéíóúñ]+/gi, '_')
    .replace(/^_|_$/g, '');

  const dataUrl = offscreen.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `diploma_${config.competition}_${participant.rank}_${safeName}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
