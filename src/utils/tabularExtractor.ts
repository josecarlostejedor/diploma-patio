import { parseRankValue, RawCandidate } from './rankingRules';

const RANK_HEADERS = [
  'puesto',
  'pos',
  'posicion',
  'posición',
  'rank',
  'ranking',
  'clasificacion',
  'clasificación',
  'lugar',
  'place',
  'orden',
  '#',
  'nº',
  'no',
  'num',
  'numero',
  'número',
];

const NAME_HEADERS = [
  'equipo',
  'team',
  'jugador',
  'player',
  'nombre',
  'name',
  'participante',
  'participant',
  'competidor',
  'club',
  'escuela',
  'ganador',
  'usuario',
  'nick',
  'squad',
];

const SCORE_HEADERS = [
  'puntos',
  'pts',
  'points',
  'score',
  'puntuacion',
  'puntuación',
  'victorias',
  'wins',
  'goles',
  'tiempo',
  'time',
  'total',
];

function normalizeHeader(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function matchesHeaderList(header: string, patterns: string[]): boolean {
  if (!header) return false;
  return patterns.some((p) => {
    const cleanP = normalizeHeader(p);
    return header === cleanP || header.includes(cleanP);
  });
}

function isLikelyHeaderRow(row: unknown[]): boolean {
  const nonEmpty = row.map((cell) => normalizeHeader(cell)).filter(Boolean);
  if (nonEmpty.length === 0) return false;
  const headerMatches = nonEmpty.filter(
    (cell) =>
      matchesHeaderList(cell, RANK_HEADERS) ||
      matchesHeaderList(cell, NAME_HEADERS) ||
      matchesHeaderList(cell, SCORE_HEADERS)
  );
  return headerMatches.length >= 1;
}

function extractNumericScore(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const cleaned = value.replace(/[^\d.,\-]/g, '').replace(',', '.');
    const parsed = parseFloat(cleaned);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

/**
 * Extrae candidatos de clasificación a partir de filas 2D (Excel, CSV, tablas Word).
 */
export function extractFromMatrix(matrix: unknown[][]): RawCandidate[] {
  const nonEmptyRows = matrix.filter(
    (row) => Array.isArray(row) && row.some((cell) => String(cell ?? '').trim() !== '')
  );
  if (nonEmptyRows.length === 0) return [];

  let startIndex = 0;
  let rankCol = -1;
  let nameCol = -1;
  let scoreCol = -1;

  if (isLikelyHeaderRow(nonEmptyRows[0])) {
    const headers = nonEmptyRows[0].map(normalizeHeader);
    headers.forEach((h, idx) => {
      if (rankCol === -1 && matchesHeaderList(h, RANK_HEADERS)) {
        rankCol = idx;
      } else if (nameCol === -1 && matchesHeaderList(h, NAME_HEADERS)) {
        nameCol = idx;
      } else if (scoreCol === -1 && matchesHeaderList(h, SCORE_HEADERS)) {
        scoreCol = idx;
      }
    });
    startIndex = 1;
  }

  const dataRows = nonEmptyRows.slice(startIndex);
  if (dataRows.length === 0) return [];

  // Si no se detectaron cabeceras explícitas, inferir columnas por contenido
  if (nameCol === -1) {
    const colCount = Math.max(...dataRows.map((r) => r.length));
    for (let c = 0; c < colCount; c++) {
      const sampleValues = dataRows
        .slice(0, 6)
        .map((r) => r[c])
        .filter((v) => String(v ?? '').trim() !== '');
      if (sampleValues.length === 0) continue;

      const rankHits = sampleValues.filter((v) => parseRankValue(v) !== null).length;
      const textHits = sampleValues.filter(
        (v) => typeof v === 'string' && parseRankValue(v) === null && /[a-zA-ZáéíóúñÁÉÍÓÚÑ]/.test(v)
      ).length;

      if (rankCol === -1 && rankHits >= Math.ceil(sampleValues.length * 0.6)) {
        rankCol = c;
      } else if (nameCol === -1 && textHits >= Math.ceil(sampleValues.length * 0.5)) {
        nameCol = c;
      } else if (scoreCol === -1 && rankCol !== c && nameCol !== c) {
        scoreCol = c;
      }
    }
  }

  // Último recurso si sigue sin detectarse columna de nombre
  if (nameCol === -1) {
    nameCol = rankCol === 0 ? 1 : 0;
  }

  const candidates: RawCandidate[] = [];

  dataRows.forEach((row, idx) => {
    const rawName = String(row[nameCol] ?? '').trim();
    if (!rawName) return;

    const parsedRank = rankCol !== -1 ? parseRankValue(row[rankCol]) : null;
    const rawScore = scoreCol !== -1 ? row[scoreCol] : undefined;
    const scoreText =
      rawScore !== undefined && String(rawScore).trim() !== ''
        ? String(rawScore).trim()
        : undefined;

    candidates.push({
      rank: parsedRank,
      name: rawName,
      extraInfo: scoreText,
      numericScore: extractNumericScore(rawScore),
      sourceRow: `Fila ${startIndex + idx + 1}`,
    });
  });

  return candidates;
}

/**
 * Extrae candidatos desde un arreglo de objetos JSON o filas SQL asociativas.
 */
export function extractFromObjects(records: Record<string, unknown>[]): RawCandidate[] {
  if (records.length === 0) return [];
  const allKeys = Array.from(new Set(records.flatMap((r) => Object.keys(r))));
  const matrix: unknown[][] = [
    allKeys,
    ...records.map((rec) => allKeys.map((k) => rec[k] ?? '')),
  ];
  return extractFromMatrix(matrix);
}
