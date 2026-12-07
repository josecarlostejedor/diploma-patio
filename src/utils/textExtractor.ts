import { parseRankValue, RawCandidate } from './rankingRules';

const HEADER_NOISE_WORDS = [
  'clasificacion',
  'clasificación',
  'ranking',
  'posiciones',
  'equipo',
  'equipos',
  'jugador',
  'jugadores',
  'participante',
  'participantes',
  'puesto',
  'puntos',
  'ptos',
  'torneo',
  'tabla',
  'standings',
  'results',
  'resultados',
  'temporada',
  'categoria',
  'categoría',
  'jornadas',
  'noticias',
  'foro',
  'borrar',
];

/**
 * Corrige errores habituales de OCR en el token inicial de puesto (ej. "lº" -> "1º")
 * y elimina ruido de bordes de tabla o iconos al inicio.
 */
function sanitizeOcrRankPrefix(line: string): string {
  return line
    .replace(/^[|[\](){}<>«»—–_\s]+/, '')
    .replace(/^([lI|])([º°.)\-\s])/, '1$2')
    .replace(/^O([º°.)\-\s])/, '0$1')
    .trim();
}

function isLikelyNoiseLine(line: string): boolean {
  const lower = line.toLowerCase().trim();
  if (lower.length < 3) return true;
  if (/^[-=_*#.\s|]+$/.test(lower)) return true;

  // Ignorar líneas de menú o cabeceras de portales deportivos
  const words = lower.split(/\s+/).filter(Boolean);
  if (
    words.length <= 6 &&
    words.filter((w) => HEADER_NOISE_WORDS.some((noise) => w.includes(noise))).length >=
      Math.ceil(words.length * 0.6)
  ) {
    return true;
  }

  return false;
}

/**
 * Limpia restos de iconos/escudos entre el puesto y el nombre,
 * así como columnas numéricas finales de tablas deportivas (PJ PG PE PP F C DF Ptos).
 */
function parseTeamAndStats(rawRemainder: string): {
  name: string;
  extraInfo?: string;
  numericScore: number | null;
} {
  // Quitar posibles símbolos OCR procedentes de escudos al principio (ej. "© ", "@ ", "| ")
  let remainder = rawRemainder
    .replace(/^[^A-Za-zÁÉÍÓÚÑáéíóúñ0-9]+/, '')
    .replace(/^[A-Za-z0-9]{1,2}\s*[|©®]\s+/, '')
    .trim();

  let extraInfo: string | undefined;
  let numericScore: number | null = null;

  // Caso 1: múltiples columnas numéricas al final (ej. "CARA-VIAS 6 5 0 1 44 11 33 15")
  const multiStatsMatch = remainder.match(
    /^([A-Za-zÁÉÍÓÚÑáéíóúñ0-9\s.&'-]{2,}?)(?:\s+|(?:\s*[|]\s*))((?:-?\d+(?:\s+|[|]+)){2,}-?\d+)\s*$/
  );

  if (multiStatsMatch) {
    remainder = multiStatsMatch[1].trim();
    const nums = multiStatsMatch[2].match(/-?\d+/g);
    if (nums && nums.length > 0) {
      const lastNum = nums[nums.length - 1];
      extraInfo = `${lastNum} pts`;
      numericScore = parseFloat(lastNum);
    }
  } else {
    // Caso 2: puntuación final explícita tras separador
    const scoreTailMatch = remainder.match(
      /^(.+?)(?:\s+[-–|]\s+|\s{2,}|\s+\()(\d+(?:[.,]\d+)?\s*(?:pts?|ptos?|puntos?|victorias?|w|goles?)?)\)?$/i
    );

    if (scoreTailMatch) {
      remainder = scoreTailMatch[1].trim();
      extraInfo = scoreTailMatch[2].trim();
      const numMatch = extraInfo.match(/\d+(?:[.,]\d+)?/);
      if (numMatch) {
        numericScore = parseFloat(numMatch[0].replace(',', '.'));
      }
    } else {
      // Caso 3: un solo número al final
      const simpleNumTail = remainder.match(
        /^([A-Za-zÁÉÍÓÚÑáéíóúñ0-9\s.&'-]{3,}?)\s+(\d{1,5})$/
      );
      if (simpleNumTail && !/\bFC\b|\bCF\b|\bTeam\b|\bESO\b/i.test(simpleNumTail[2])) {
        remainder = simpleNumTail[1].trim();
        extraInfo = `${simpleNumTail[2]} pts`;
        numericScore = parseFloat(simpleNumTail[2]);
      }
    }
  }

  return {
    name: remainder.replace(/^[-–|:\s]+|[-–|:\s]+$/g, ''),
    extraInfo,
    numericScore,
  };
}

/**
 * Extrae puestos y nombres de equipos/jugadores desde texto plano
 * (resultado de OCR en imágenes o párrafos de documentos Word).
 */
export function extractFromPlainText(rawText: string): RawCandidate[] {
  const lines = rawText
    .split(/\r?\n/)
    .map(sanitizeOcrRankPrefix)
    .filter((line) => !isLikelyNoiseLine(line));

  const candidates: RawCandidate[] = [];

  lines.forEach((line, index) => {
    // Patrón A: puesto al inicio de línea (incluye filas con símbolos de escudo intermedios)
    const leadingMatch = line.match(
      /^(?:#|puesto\s*|pos\.?\s*)?(\d{1,3}|[lI])(?:\s*[º°.)\]:\-]|\s*[|©®@*•]+\s*|\s+)(.+)$/i
    );

    if (leadingMatch) {
      const rankToken = leadingMatch[1].replace(/[lI]/, '1');
      const parsedRank = parseRankValue(rankToken);
      const parsed = parseTeamAndStats(leadingMatch[2]);

      if (
        parsedRank !== null &&
        parsed.name.length >= 2 &&
        /[A-Za-zÁÉÍÓÚÑáéíóúñ]/.test(parsed.name)
      ) {
        candidates.push({
          rank: parsedRank,
          name: parsed.name,
          extraInfo: parsed.extraInfo,
          numericScore: parsed.numericScore,
          sourceRow: `Línea ${index + 1}`,
        });
        return;
      }
    }

    // Patrón B: puesto al final (ej: "Equipo Alpha - 1º", "Los Tigres (2º)")
    const trailingMatch = line.match(
      /^([A-Za-zÁÉÍÓÚÑáéíóúñ0-9\s.&'-]{2,}?)\s*[-–|(]\s*(\d{1,3}[º°]?)\s*\)?$/
    );
    if (trailingMatch) {
      const parsedRank = parseRankValue(trailingMatch[2]);
      if (parsedRank !== null) {
        candidates.push({
          rank: parsedRank,
          name: trailingMatch[1].trim(),
          sourceRow: `Línea ${index + 1}`,
        });
        return;
      }
    }

    // Patrón C: separadores por tabulación, tuberías o punto y coma
    const delimitedParts = line
      .split(/\t|\s{3,}|;|\s*\|\s*/)
      .map((p) => p.trim())
      .filter(Boolean);
    if (delimitedParts.length >= 2) {
      const firstRank = parseRankValue(delimitedParts[0]);
      if (firstRank !== null) {
        const textPart = delimitedParts
          .slice(1)
          .find((part) => /[A-Za-zÁÉÍÓÚÑáéíóúñ]{2,}/.test(part));
        if (textPart) {
          const lastPart = delimitedParts[delimitedParts.length - 1];
          const extra =
            lastPart !== textPart && /^\d+$/.test(lastPart)
              ? `${lastPart} pts`
              : undefined;
          candidates.push({
            rank: firstRank,
            name: textPart,
            extraInfo: extra,
            sourceRow: `Línea ${index + 1}`,
          });
        }
      }
    }
  });

  return candidates;
}
