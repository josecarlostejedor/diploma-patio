import { ParticipantEntry } from '../types/tournament';

const SPANISH_ORDINALS: Record<string, number> = {
  primero: 1,
  primer: 1,
  '1er': 1,
  segundo: 2,
  '2do': 2,
  tercero: 3,
  tercer: 3,
  '3er': 3,
  cuarto: 4,
  '4to': 4,
  quinto: 5,
  '5to': 5,
  sexto: 6,
  '6to': 6,
  septimo: 7,
  séptimo: 7,
  '7mo': 7,
  octavo: 8,
  '8vo': 8,
  noveno: 9,
  '9no': 9,
  decimo: 10,
  décimo: 10,
  '10mo': 10,
};

/**
 * Convierte un texto o número de puesto (ej. "1º", "#2", "3.", "Primero")
 * en un entero positivo. Devuelve null si no es un puesto válido.
 */
export function parseRankValue(raw: unknown): number | null {
  if (typeof raw === 'number') {
    if (Number.isFinite(raw) && raw >= 1 && raw <= 999) {
      return Math.round(raw);
    }
    return null;
  }

  if (typeof raw !== 'string') return null;

  const normalized = raw
    .trim()
    .toLowerCase()
    .replace(/^[#nº°.\-\s]+/i, '')
    .replace(/[º°.)\]:\-]+$/g, '')
    .trim();

  if (!normalized) return null;

  if (SPANISH_ORDINALS[normalized] !== undefined) {
    return SPANISH_ORDINALS[normalized];
  }

  const ordinalMatch = normalized.match(/^(\d{1,3})(?:st|nd|rd|th|er|do|to|mo|vo|no|o|a)?$/i);
  if (ordinalMatch) {
    const val = parseInt(ordinalMatch[1], 10);
    return val >= 1 && val <= 999 ? val : null;
  }

  return null;
}

/**
 * Formatea un puesto numérico al estándar ordinal en español.
 */
export function formatRankLabel(rank: number): string {
  return `${rank}º`;
}

export interface RawCandidate {
  rank: number | null;
  name: string;
  extraInfo?: string;
  sourceRow?: string;
  numericScore?: number | null;
}

/**
 * Aplica estrictamente la regla de negocio del torneo:
 * - Ordena a los participantes por puesto ascendente (o puntuación descendente si no hay puesto).
 * - Computa ÚNICAMENTE los 6 primeros puestos (1º al 6º).
 * - Descarta automáticamente del puesto 7º en adelante.
 */
export function applyTopSixRule(candidates: RawCandidate[]): {
  topSix: ParticipantEntry[];
  discarded: ParticipantEntry[];
  warnings: string[];
} {
  const warnings: string[] = [];

  // Limpiar nombres vacíos o duplicados exactos manteniendo el mejor puesto
  const cleaned = candidates
    .map((item) => ({
      ...item,
      name: item.name.replace(/\s+/g, ' ').trim(),
    }))
    .filter((item) => item.name.length >= 2);

  if (cleaned.length === 0) {
    return {
      topSix: [],
      discarded: [],
      warnings: ['No se encontraron nombres de equipos o jugadores válidos en el archivo.'],
    };
  }

  const hasExplicitRanks = cleaned.some((item) => item.rank !== null && item.rank > 0);
  const hasNumericScores = cleaned.some(
    (item) => item.numericScore !== null && item.numericScore !== undefined
  );

  let ordered: RawCandidate[];

  if (hasExplicitRanks) {
    ordered = [...cleaned].sort((a, b) => {
      const rankA = a.rank ?? Number.MAX_SAFE_INTEGER;
      const rankB = b.rank ?? Number.MAX_SAFE_INTEGER;
      return rankA - rankB;
    });
  } else if (hasNumericScores) {
    warnings.push(
      'No se detectó columna de puesto explícita; se ordenaron los participantes por puntuación descendente.'
    );
    ordered = [...cleaned].sort((a, b) => {
      const scoreA = a.numericScore ?? -Infinity;
      const scoreB = b.numericScore ?? -Infinity;
      return scoreB - scoreA;
    });
  } else {
    warnings.push(
      'No se detectaron números de puesto explícitos; se asignó el orden secuencial de aparición.'
    );
    ordered = [...cleaned];
  }

  // Deduplicar por nombre normalizado manteniendo la mejor posición
  const seenNames = new Set<string>();
  const uniqueOrdered: ParticipantEntry[] = [];

  ordered.forEach((item) => {
    const key = item.name.toLowerCase();
    if (seenNames.has(key)) return;
    seenNames.add(key);

    const assignedRank =
      hasExplicitRanks && item.rank !== null ? item.rank : uniqueOrdered.length + 1;

    uniqueOrdered.push({
      rank: assignedRank,
      rankLabel: formatRankLabel(assignedRank),
      name: item.name,
      extraInfo: item.extraInfo,
      sourceRow: item.sourceRow,
    });
  });

  // Regla de negocio: solo computan los seis primeros puestos (puesto 1 al 6 y máximo 6 registros)
  const topSix: ParticipantEntry[] = [];
  const discarded: ParticipantEntry[] = [];

  for (const entry of uniqueOrdered) {
    if (topSix.length < 6 && entry.rank >= 1 && entry.rank <= 6) {
      topSix.push(entry);
    } else {
      discarded.push(entry);
    }
  }

  return { topSix, discarded, warnings };
}
