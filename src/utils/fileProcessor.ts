import * as XLSX from 'xlsx';
import mammoth from 'mammoth';
import { createWorker, PSM } from 'tesseract.js';
import {
  ExtractionProgress,
  ExtractionResult,
  SupportedFormatCategory,
} from '../types/tournament';
import { applyTopSixRule, RawCandidate } from './rankingRules';
import { extractFromMatrix, extractFromObjects } from './tabularExtractor';
import { extractFromSql } from './sqlParser';
import { extractFromPlainText } from './textExtractor';
import { extractFromTsvTable } from './tsvTableExtractor';

const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'bmp', 'gif'];
const EXCEL_EXTENSIONS = ['xlsx', 'xls', 'ods'];
const CSV_EXTENSIONS = ['csv', 'tsv'];

export function detectFormatCategory(fileName: string): {
  extension: string;
  category: SupportedFormatCategory | null;
} {
  const parts = fileName.toLowerCase().split('.');
  const extension = parts.length > 1 ? parts.pop() || '' : '';

  if (IMAGE_EXTENSIONS.includes(extension)) return { extension, category: 'imagen' };
  if (extension === 'docx') return { extension, category: 'word' };
  if (EXCEL_EXTENSIONS.includes(extension)) return { extension, category: 'excel' };
  if (CSV_EXTENSIONS.includes(extension)) return { extension, category: 'csv' };
  if (extension === 'json') return { extension, category: 'json' };
  if (extension === 'sql') return { extension, category: 'sql' };

  return { extension, category: null };
}

function unwrapJsonRecords(parsed: unknown): Record<string, unknown>[] | unknown[][] | null {
  if (Array.isArray(parsed)) {
    if (parsed.length === 0) return [];
    if (Array.isArray(parsed[0])) return parsed as unknown[][];
    if (typeof parsed[0] === 'object' && parsed[0] !== null) {
      return parsed as Record<string, unknown>[];
    }
  }

  if (typeof parsed === 'object' && parsed !== null) {
    const obj = parsed as Record<string, unknown>;
    const priorityKeys = [
      'clasificacion',
      'clasificación',
      'standings',
      'ranking',
      'resultados',
      'results',
      'equipos',
      'teams',
      'jugadores',
      'players',
      'participantes',
      'participants',
      'data',
      'rows',
      'items',
    ];

    for (const key of priorityKeys) {
      if (key in obj) {
        const inner = unwrapJsonRecords(obj[key]);
        if (inner) return inner;
      }
    }

    for (const val of Object.values(obj)) {
      if (Array.isArray(val) && val.length > 0) {
        const inner = unwrapJsonRecords(val);
        if (inner) return inner;
      }
    }
  }

  return null;
}

function fileToBase64(file: File): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const commaIndex = dataUrl.indexOf(',');
      if (commaIndex === -1) {
        reject(new Error('No se pudo codificar la imagen en base64.'));
        return;
      }
      resolve({
        base64: dataUrl.slice(commaIndex + 1),
        mimeType: file.type || 'image/png',
      });
    };
    reader.onerror = () => reject(new Error('Error leyendo la imagen seleccionada.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Prepara la imagen sobre fondo blanco opaco sin filtros agresivos de brillo/contraste
 * (que rompen textos azules o finos de tablas web), escalando suavemente solo si es pequeña.
 */
async function prepareCleanImageForOcr(
  file: File,
  useGentleGrayscale = false
): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = bitmap.width < 900 ? 2 : 1;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      return file;
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (useGentleGrayscale) {
      ctx.filter = 'grayscale(100%) contrast(120%)';
    }
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    return await new Promise<Blob>((resolve) => {
      canvas.toBlob((blob) => resolve(blob || file), 'image/png');
    });
  } catch {
    return file;
  }
}

function scoreOcrCandidates(items: RawCandidate[]): number {
  if (items.length === 0) return 0;
  let score = items.length * 100;
  for (const item of items) {
    const words = item.name.trim().split(/\s+/).filter(Boolean);
    const realWords = words.filter(
      (w) => w.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g, '').length >= 3
    ).length;
    const singleLetters = words.filter((w) => w.length === 1).length;
    score += realWords * 25 - singleLetters * 20;
  }
  return score;
}

interface ServerImageExtractionResponse {
  rawText?: string;
  participants?: Array<{
    rank?: number;
    name?: string;
    extraInfo?: string;
  }>;
  code?: string;
  error?: string;
}

async function extractImageViaServer(file: File): Promise<{
  candidates: RawCandidate[];
  rawText: string;
} | null> {
  const { base64, mimeType } = await fileToBase64(file);

  let response: Response;
  try {
    response = await fetch('/api/extract-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64: base64, mimeType }),
    });
  } catch {
    // Sin servidor activo (entorno estático / Electron sin backend)
    return null;
  }

  // Entorno estático sin endpoint o sin clave configurada: activar Tesseract local
  if (response.status === 404 || response.status === 405 || response.status === 501) {
    return null;
  }

  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  const bodyText = await response.text();
  const trimmed = bodyText.trim();

  // Si un proxy o servidor estático SPA devolvió HTML (<!doctype html>...), usar OCR local
  if (!contentType.includes('application/json') || trimmed.startsWith('<')) {
    return null;
  }

  let data: ServerImageExtractionResponse;
  try {
    data = JSON.parse(trimmed) as ServerImageExtractionResponse;
  } catch {
    return null;
  }

  if (!response.ok) {
    throw new Error(data.error || 'No se pudo analizar la imagen en el servidor.');
  }

  const participants = Array.isArray(data.participants) ? data.participants : [];
  const candidates: RawCandidate[] = participants
    .filter((p) => typeof p.name === 'string' && p.name.trim().length > 0)
    .map((p, idx) => ({
      rank: typeof p.rank === 'number' ? p.rank : idx + 1,
      name: String(p.name).trim(),
      extraInfo: p.extraInfo ? String(p.extraInfo).trim() : undefined,
      sourceRow: `Tabla visual #${idx + 1}`,
    }));

  const rawText =
    data.rawText?.trim() ||
    candidates
      .map((c) => `${c.rank}º - ${c.name}${c.extraInfo ? ` (${c.extraInfo})` : ''}`)
      .join('\n');

  return { candidates, rawText };
}

/**
 * Procesa cualquier archivo soportado (Imagen, Word, Excel, CSV, JSON, SQL),
 * extrae los equipos/jugadores con sus puestos y aplica la regla del Top 6.
 */
export async function processTournamentFile(
  file: File,
  onProgress?: (progress: ExtractionProgress) => void
): Promise<ExtractionResult> {
  const { extension, category } = detectFormatCategory(file.name);

  if (!category) {
    throw new Error(
      `Formato ".${extension || 'desconocido'}" no compatible. Sube imágenes (JPG, PNG, WEBP), Word (.docx) o bases de datos (.csv, .xlsx, .json, .sql).`
    );
  }

  onProgress?.({
    stage: 'reading',
    label: `Leyendo archivo ${file.name}...`,
    percent: 15,
  });

  let candidates: RawCandidate[] = [];
  let rawPreview = '';
  let imagePreviewUrl: string | undefined;
  const extraWarnings: string[] = [];

  if (category === 'imagen') {
    imagePreviewUrl = URL.createObjectURL(file);
    onProgress?.({
      stage: 'ocr',
      label: 'Analizando tabla y puestos en la imagen...',
      percent: 35,
    });

    // 1. Intentar extracción visual estructurada vía endpoint del servidor
    const serverResult = await extractImageViaServer(file);

    if (serverResult) {
      rawPreview = serverResult.rawText;
      candidates = serverResult.candidates;
    } else {
      // 2. Respaldo local con imagen limpia + Tesseract.js
      onProgress?.({
        stage: 'ocr',
        label: 'Ejecutando OCR local (Tesseract.js)...',
        percent: 45,
      });

      const cleanBlob = await prepareCleanImageForOcr(file, false);
      const worker = await createWorker('spa+eng', 1, {
        logger: (msg) => {
          if (msg.status === 'recognizing text' && typeof msg.progress === 'number') {
            const pct = Math.min(85, 45 + Math.round(msg.progress * 40));
            onProgress?.({
              stage: 'ocr',
              label: `Reconociendo texto de la imagen (${Math.round(msg.progress * 100)}%)...`,
              percent: pct,
            });
          }
        },
      });

      try {
        await worker.setParameters({
          tessedit_pageseg_mode: PSM.SPARSE_TEXT,
        });
        const firstPass = await worker.recognize(cleanBlob, {}, { tsv: true });
        const tsvResult = extractFromTsvTable(firstPass.data.tsv || '');
        rawPreview = tsvResult.reconstructedText || firstPass.data.text.trim();
        candidates =
          tsvResult.candidates.length > 0
            ? tsvResult.candidates
            : extractFromPlainText(firstPass.data.text.trim());

        if (candidates.length < 6) {
          await worker.setParameters({
            tessedit_pageseg_mode: PSM.AUTO,
          });
          const secondPass = await worker.recognize(cleanBlob, {}, { tsv: true });
          const secondTsv = extractFromTsvTable(secondPass.data.tsv || '');
          const secondText = secondTsv.reconstructedText || secondPass.data.text.trim();
          const secondCandidates =
            secondTsv.candidates.length > 0
              ? secondTsv.candidates
              : extractFromPlainText(secondPass.data.text.trim());
          if (scoreOcrCandidates(secondCandidates) > scoreOcrCandidates(candidates)) {
            rawPreview = secondText;
            candidates = secondCandidates;
          }
        }

        if (candidates.length < 2) {
          const gentleBlob = await prepareCleanImageForOcr(file, true);
          await worker.setParameters({
            tessedit_pageseg_mode: PSM.SPARSE_TEXT,
          });
          const thirdPass = await worker.recognize(gentleBlob, {}, { tsv: true });
          const thirdTsv = extractFromTsvTable(thirdPass.data.tsv || '');
          const thirdText = thirdTsv.reconstructedText || thirdPass.data.text.trim();
          const thirdCandidates =
            thirdTsv.candidates.length > 0
              ? thirdTsv.candidates
              : extractFromPlainText(thirdPass.data.text.trim());
          if (scoreOcrCandidates(thirdCandidates) > scoreOcrCandidates(candidates)) {
            rawPreview = thirdText;
            candidates = thirdCandidates;
          }
        }
      } finally {
        await worker.terminate();
      }
    }
  } else if (category === 'word') {
    onProgress?.({
      stage: 'parsing',
      label: 'Extrayendo tablas y texto del documento Word (.docx)...',
      percent: 45,
    });

    const arrayBuffer = await file.arrayBuffer();
    const htmlResult = await mammoth.convertToHtml({ arrayBuffer });
    const textResult = await mammoth.extractRawText({ arrayBuffer });
    rawPreview = textResult.value.trim();

    const doc = new DOMParser().parseFromString(htmlResult.value, 'text/html');
    const tables = Array.from(doc.querySelectorAll('table'));

    for (const table of tables) {
      const matrix = Array.from(table.querySelectorAll('tr')).map((tr) =>
        Array.from(tr.querySelectorAll('th, td')).map((cell) =>
          (cell.textContent || '').trim()
        )
      );
      const tableCandidates = extractFromMatrix(matrix);
      if (tableCandidates.length > 0) {
        candidates = [...candidates, ...tableCandidates];
      }
    }

    if (candidates.length === 0) {
      candidates = extractFromPlainText(rawPreview);
    }
  } else if (category === 'excel' || category === 'csv') {
    onProgress?.({
      stage: 'parsing',
      label: `Analizando hoja de cálculo (${extension.toUpperCase()}) con SheetJS...`,
      percent: 55,
    });

    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];

    if (!firstSheetName) {
      throw new Error('El archivo no contiene hojas de datos legibles.');
    }

    if (workbook.SheetNames.length > 1) {
      extraWarnings.push(
        `El libro contiene ${workbook.SheetNames.length} hojas; se analizó la hoja principal "${firstSheetName}".`
      );
    }

    const sheet = workbook.Sheets[firstSheetName];
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: '',
    });

    rawPreview = XLSX.utils.sheet_to_csv(sheet);
    candidates = extractFromMatrix(matrix);
  } else if (category === 'json') {
    onProgress?.({
      stage: 'parsing',
      label: 'Analizando estructura JSON...',
      percent: 55,
    });

    const text = await file.text();
    rawPreview = text.trim();
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error(
        'El archivo JSON no contiene datos válidos o tiene un formato incorrecto.'
      );
    }
    const unwrapped = unwrapJsonRecords(parsed);

    if (!unwrapped) {
      throw new Error(
        'La estructura JSON no contiene una lista de clasificación reconocible.'
      );
    }

    if (unwrapped.length > 0 && Array.isArray(unwrapped[0])) {
      candidates = extractFromMatrix(unwrapped as unknown[][]);
    } else {
      candidates = extractFromObjects(unwrapped as Record<string, unknown>[]);
    }
  } else if (category === 'sql') {
    onProgress?.({
      stage: 'parsing',
      label: 'Analizando sentencias SQL (CREATE / INSERT)...',
      percent: 55,
    });

    const text = await file.text();
    rawPreview = text.trim();
    candidates = extractFromSql(text);

    if (candidates.length === 0) {
      candidates = extractFromPlainText(text);
    }
  }

  onProgress?.({
    stage: 'filtering',
    label: 'Aplicando regla de negocio (Top 6 primeros puestos)...',
    percent: 90,
  });

  const { topSix, discarded, warnings } = applyTopSixRule(candidates);

  onProgress?.({
    stage: 'done',
    label: 'Análisis completado',
    percent: 100,
  });

  return {
    id: crypto.randomUUID(),
    fileName: file.name,
    fileSizeBytes: file.size,
    fileExtension: extension.toUpperCase(),
    formatCategory: category,
    processedAt: new Date().toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
    topSix,
    discarded,
    totalDetected: topSix.length + discarded.length,
    rawPreview: rawPreview || '(Sin contenido textual extraído)',
    imagePreviewUrl,
    warnings: [...extraWarnings, ...warnings],
  };
}
