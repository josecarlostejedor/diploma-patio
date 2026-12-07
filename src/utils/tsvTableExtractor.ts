import { parseRankValue, RawCandidate } from './rankingRules';
import { extractFromPlainText } from './textExtractor';

interface TsvWord {
  x: number;
  y: number;
  w: number;
  h: number;
  cy: number;
  text: string;
}

interface TsvRow {
  cy: number;
  words: TsvWord[];
  fullLine: string;
}

const NON_PARTICIPANT_LINE_PATTERNS = [
  /^ies\s+luc[ií]a\s+de\s+medrano$/i,
  /\btemporada\b/i,
  /\bcategor[ií]a\b/i,
  /\bclasificaci[oó]n\b/i,
  /\bnoticias\b.*\bforo\b/i,
  /\bjornadas\b/i,
  /\bequipo\b.*\b(pj|ptos?|puntos)\b/i,
  /\b(jugador|participante|nombre)\b.*\b(ptos?|puntos|ranking|puesto)\b/i,
  /^liga\s+torneo\b/i,
];

const EXACT_HEADER_CELLS = new Set([
  'equipo',
  'equipos',
  'jugador',
  'jugadores',
  'participante',
  'participantes',
  'nombre',
  'club',
  'escuela',
  'puesto',
  'posicion',
  'posición',
  'pos',
  'puntos',
  'ptos',
  'pts',
  'ranking',
  'clasificacion',
  'clasificación',
]);

function isHeaderOrMenuNoise(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 2) return true;
  if (/^[\d\s.,\-+|©®]+$/.test(trimmed)) return true;
  if (EXACT_HEADER_CELLS.has(trimmed.toLowerCase())) return true;
  return NON_PARTICIPANT_LINE_PATTERNS.some((rx) => rx.test(trimmed));
}

/**
 * Parsea la salida TSV de Tesseract.js y agrupa las palabras en filas
 * horizontales según su coordenada vertical (cy).
 */
function parseTsvToRows(tsv: string): { rows: TsvRow[]; medianH: number } {
  const lines = tsv.split(/\r?\n/).slice(1);
  const words: TsvWord[] = [];

  for (const line of lines) {
    const cols = line.split('\t');
    if (cols.length < 12) continue;
    if (cols[0] !== '5') continue; // Nivel 5 = palabra individual

    const text = cols[11].trim();
    if (!text) continue;

    const x = parseInt(cols[6], 10);
    const y = parseInt(cols[7], 10);
    const w = parseInt(cols[8], 10);
    const h = parseInt(cols[9], 10);
    if (![x, y, w, h].every(Number.isFinite)) continue;

    words.push({ x, y, w, h, cy: y + h / 2, text });
  }

  if (words.length === 0) return { rows: [], medianH: 16 };

  const heights = words.map((w) => w.h).sort((a, b) => a - b);
  const medianH = heights[Math.floor(heights.length / 2)] || 16;
  const rowThreshold = Math.max(14, medianH * 0.9);

  // Ordenar de arriba hacia abajo para agrupar en filas
  const byY = [...words].sort((a, b) => a.cy - b.cy);
  const clusters: TsvWord[][] = [];

  for (const word of byY) {
    const lastCluster = clusters[clusters.length - 1];
    if (!lastCluster) {
      clusters.push([word]);
      continue;
    }
    const avgCy =
      lastCluster.reduce((sum, item) => sum + item.cy, 0) / lastCluster.length;
    if (Math.abs(word.cy - avgCy) <= rowThreshold) {
      lastCluster.push(word);
    } else {
      clusters.push([word]);
    }
  }

  const rows = clusters.map((cluster) => {
    const sortedWords = [...cluster].sort((a, b) => a.x - b.x);
    const avgCy =
      sortedWords.reduce((sum, item) => sum + item.cy, 0) / sortedWords.length;
    return {
      cy: avgCy,
      words: sortedWords,
      fullLine: sortedWords.map((w) => w.text).join(' '),
    };
  });

  return { rows, medianH };
}

function isOrdinalMarkerOnly(text: string): boolean {
  return /^(?:#|nº|no)?\s*\d{1,3}\s*(?:er|ro|do|to|mo|vo|no|o|a|º|°)?$/i.test(
    text.trim()
  );
}

/**
 * Reconstruye candidatos de clasificación a partir de la geometría TSV de Tesseract:
 * 1. Detecta la columna vertical alineada de nombres de equipos/jugadores en la tabla
 *    ignorando posibles artefactos OCR de iconos o escudos a la izquierda.
 * 2. Compara con el parser de texto plano línea por línea y devuelve el conjunto más completo.
 */
export function extractFromTsvTable(tsv: string): {
  candidates: RawCandidate[];
  reconstructedText: string;
} {
  const { rows, medianH } = parseTsvToRows(tsv);
  const reconstructedText = rows.map((r) => r.fullLine).join('\n');

  if (rows.length === 0) {
    return { candidates: [], reconstructedText: '' };
  }

  const directCandidates = extractFromPlainText(reconstructedText);

  interface CellEntry {
    x: number;
    text: string;
  }

  interface ParsedTableRow {
    cy: number;
    cells: CellEntry[];
    alphaCells: { index: number; x: number; text: string }[];
  }

  const gapThreshold = Math.max(14, medianH * 1.05);
  const parsedRows: ParsedTableRow[] = [];

  for (const row of rows) {
    if (isHeaderOrMenuNoise(row.fullLine)) continue;

    const wordCells: TsvWord[][] = [];
    for (const word of row.words) {
      const prevCell = wordCells[wordCells.length - 1];
      if (!prevCell) {
        wordCells.push([word]);
        continue;
      }
      const lastWord = prevCell[prevCell.length - 1];
      const gap = word.x - (lastWord.x + lastWord.w);
      if (gap > gapThreshold) {
        wordCells.push([word]);
      } else {
        prevCell.push(word);
      }
    }

    const cells: CellEntry[] = wordCells.map((cellWords) => ({
      x: cellWords[0].x,
      text: cellWords.map((w) => w.text).join(' ').trim(),
    }));

    const alphaCells: { index: number; x: number; text: string }[] = [];
    cells.forEach((cell, idx) => {
      if (
        cell.text.length >= 2 &&
        /[A-Za-zÁÉÍÓÚÑáéíóúñ]{2,}/.test(cell.text) &&
        !isOrdinalMarkerOnly(cell.text) &&
        !isHeaderOrMenuNoise(cell.text)
      ) {
        alphaCells.push({ index: idx, x: cell.x, text: cell.text });
      }
    });

    if (alphaCells.length === 0) continue;
    parsedRows.push({ cy: row.cy, cells, alphaCells });
  }

  if (parsedRows.length < 2) {
    return { candidates: directCandidates, reconstructedText };
  }

  // Encontrar la coordenada X dominante donde se alinean los nombres de equipos/jugadores
  const toleranceX = Math.max(34, medianH * 2.4);
  const anchorXs = parsedRows.flatMap((r) => r.alphaCells.map((c) => c.x));

  let bestAnchorX = anchorXs[0];
  let bestScore = -1;

  for (const anchorX of anchorXs) {
    let matchedRows = 0;
    let totalNameChars = 0;
    for (const row of parsedRows) {
      const matching = row.alphaCells.find(
        (c) => Math.abs(c.x - anchorX) <= toleranceX
      );
      if (matching) {
        matchedRows++;
        totalNameChars += Math.min(matching.text.length, 24);
      }
    }
    const score = matchedRows * 100 + totalNameChars;
    if (score > bestScore) {
      bestScore = score;
      bestAnchorX = anchorX;
    }
  }

  interface RowSegment {
    cy: number;
    rank: number | null;
    name: string;
    extraInfo?: string;
  }

  const alignedRows: RowSegment[] = [];

  for (const row of parsedRows) {
    let bestCell: { index: number; x: number; text: string } | null = null;
    let bestDist = Infinity;

    for (const cell of row.alphaCells) {
      const dist = Math.abs(cell.x - bestAnchorX);
      if (dist <= toleranceX && dist < bestDist) {
        bestDist = dist;
        bestCell = cell;
      }
    }

    if (!bestCell) continue;

    // Buscar número de puesto a la izquierda de la columna de nombres
    let detectedRank: number | null = null;
    for (let c = 0; c < bestCell.index; c++) {
      const maybeRank = parseRankValue(row.cells[c].text);
      if (maybeRank !== null && maybeRank <= 50) {
        detectedRank = maybeRank;
        break;
      }
    }

    // Buscar última celda numérica a la derecha como dato informativo
    let extraInfo: string | undefined;
    for (let c = row.cells.length - 1; c > bestCell.index; c--) {
      const cellText = row.cells[c].text;
      if (/^-?\d+$/.test(cellText)) {
        extraInfo = `${cellText} pts`;
        break;
      }
    }

    alignedRows.push({
      cy: row.cy,
      rank: detectedRank,
      name: bestCell.text,
      extraInfo,
    });
  }

  let tableCandidates: RawCandidate[] = [];
  if (alignedRows.length >= 2) {
    const ordered = [...alignedRows].sort((a, b) => a.cy - b.cy);
    const hasAllMonotonicRanks =
      ordered.every((item) => item.rank !== null) &&
      ordered.every(
        (item, idx) => idx === 0 || (item.rank as number) > (ordered[idx - 1].rank as number)
      );

    tableCandidates = ordered.map((item, idx) => ({
      rank: hasAllMonotonicRanks ? item.rank : idx + 1,
      name: item.name,
      extraInfo: item.extraInfo,
      sourceRow: `Fila tabla #${idx + 1}`,
    }));
  }

  if (tableCandidates.length > directCandidates.length) {
    return { candidates: tableCandidates, reconstructedText };
  }

  if (
    tableCandidates.length >= 2 &&
    tableCandidates.length === directCandidates.length
  ) {
    return { candidates: tableCandidates, reconstructedText };
  }

  return {
    candidates:
      directCandidates.length > 0 ? directCandidates : tableCandidates,
    reconstructedText,
  };
}
