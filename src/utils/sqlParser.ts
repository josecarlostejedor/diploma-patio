import { extractFromMatrix, extractFromObjects } from './tabularExtractor';
import { RawCandidate } from './rankingRules';

/**
 * Tokeniza una lista de valores dentro de una tupla SQL: (1, 'Equipo Alpha', 25)
 * respetando comillas simples, dobles y escapes.
 */
function parseSqlTuple(tupleContent: string): unknown[] {
  const values: unknown[] = [];
  let current = '';
  let inSingleQuote = false;
  let inDoubleQuote = false;
  let isStringToken = false;

  for (let i = 0; i < tupleContent.length; i++) {
    const char = tupleContent[i];
    const nextChar = tupleContent[i + 1];

    if (inSingleQuote) {
      if (char === '\\' && nextChar !== undefined) {
        current += nextChar;
        i++;
      } else if (char === "'" && nextChar === "'") {
        current += "'";
        i++;
      } else if (char === "'") {
        inSingleQuote = false;
      } else {
        current += char;
      }
      continue;
    }

    if (inDoubleQuote) {
      if (char === '\\' && nextChar !== undefined) {
        current += nextChar;
        i++;
      } else if (char === '"' && nextChar === '"') {
        current += '"';
        i++;
      } else if (char === '"') {
        inDoubleQuote = false;
      } else {
        current += char;
      }
      continue;
    }

    if (char === "'") {
      inSingleQuote = true;
      isStringToken = true;
    } else if (char === '"') {
      inDoubleQuote = true;
      isStringToken = true;
    } else if (char === ',') {
      values.push(normalizeSqlToken(current, isStringToken));
      current = '';
      isStringToken = false;
    } else {
      current += char;
    }
  }

  if (current.length > 0 || isStringToken) {
    values.push(normalizeSqlToken(current, isStringToken));
  }

  return values;
}

function normalizeSqlToken(raw: string, wasQuoted: boolean): unknown {
  const trimmed = raw.trim();
  if (wasQuoted) return trimmed;
  if (/^null$/i.test(trimmed)) return '';
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);
  return trimmed;
}

/**
 * Extrae todas las tuplas (...) tras la cláusula VALUES.
 */
function extractValueTuples(valuesClause: string): unknown[][] {
  const tuples: unknown[][] = [];
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let start = -1;

  for (let i = 0; i < valuesClause.length; i++) {
    const ch = valuesClause[i];
    const prev = valuesClause[i - 1];

    if (ch === "'" && !inDouble && prev !== '\\') {
      inSingle = !inSingle;
    } else if (ch === '"' && !inSingle && prev !== '\\') {
      inDouble = !inDouble;
    }

    if (inSingle || inDouble) continue;

    if (ch === '(') {
      if (depth === 0) start = i + 1;
      depth++;
    } else if (ch === ')') {
      depth--;
      if (depth === 0 && start !== -1) {
        tuples.push(parseSqlTuple(valuesClause.slice(start, i)));
        start = -1;
      }
    }
  }

  return tuples;
}

/**
 * Analiza un archivo .sql buscando definiciones CREATE TABLE e INSERT INTO
 * y devuelve los candidatos de clasificación extraídos.
 */
export function extractFromSql(sqlContent: string): RawCandidate[] {
  // Eliminar comentarios SQL (-- y /* ... */)
  const cleanSql = sqlContent
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/--.*$/gm, ' ');

  const tableSchemas = new Map<string, string[]>();

  // 1. Detectar columnas en CREATE TABLE
  const createRegex =
    /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?[`"']?([\w.]+)[`"']?\s*\(([\s\S]*?)\)\s*;/gi;
  let createMatch: RegExpExecArray | null;
  while ((createMatch = createRegex.exec(cleanSql)) !== null) {
    const tableName = createMatch[1].toLowerCase();
    const body = createMatch[2];
    const cols: string[] = [];

    body.split(',').forEach((part) => {
      const trimmed = part.trim();
      if (
        !trimmed ||
        /^(PRIMARY|FOREIGN|UNIQUE|KEY|INDEX|CONSTRAINT|CHECK)\b/i.test(trimmed)
      ) {
        return;
      }
      const colMatch = trimmed.match(/^[`"']?(\w+)[`"']?/);
      if (colMatch) cols.push(colMatch[1]);
    });

    if (cols.length > 0) {
      tableSchemas.set(tableName, cols);
    }
  }

  // 2. Detectar sentencias INSERT INTO ... VALUES ...
  const insertRegex =
    /INSERT\s+(?:INTO\s+)?[`"']?([\w.]+)[`"']?(?:\s*\(([^)]+)\))?\s+VALUES\s*([\s\S]*?);/gi;

  const collectedObjects: Record<string, unknown>[] = [];
  const collectedRows: unknown[][] = [];

  let insertMatch: RegExpExecArray | null;
  while ((insertMatch = insertRegex.exec(cleanSql)) !== null) {
    const tableName = insertMatch[1].toLowerCase();
    const explicitCols = insertMatch[2]
      ? insertMatch[2].split(',').map((c) => c.trim().replace(/[`"']/g, ''))
      : tableSchemas.get(tableName);

    const tuples = extractValueTuples(insertMatch[3]);
    tuples.forEach((tuple) => {
      if (explicitCols && explicitCols.length === tuple.length) {
        const obj: Record<string, unknown> = {};
        explicitCols.forEach((col, idx) => {
          obj[col] = tuple[idx];
        });
        collectedObjects.push(obj);
      } else {
        collectedRows.push(tuple);
      }
    });
  }

  if (collectedObjects.length > 0) {
    return extractFromObjects(collectedObjects);
  }

  if (collectedRows.length > 0) {
    return extractFromMatrix(collectedRows);
  }

  return [];
}
