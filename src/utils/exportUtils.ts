import { ExtractionResult } from '../types/tournament';

function downloadBlob(blob: Blob, filename: string) {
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
 * Exporta únicamente los 6 primeros puestos computados a un archivo CSV UTF-8 con BOM.
 */
export function exportTopSixToCsv(result: ExtractionResult) {
  const header = ['Puesto', 'Equipo / Jugador', 'Dato adicional'];
  const rows = result.topSix.map((item) => [
    item.rankLabel,
    `"${item.name.replace(/"/g, '""')}"`,
    `"${(item.extraInfo ?? '').replace(/"/g, '""')}"`,
  ]);

  const csvContent = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const baseName = result.fileName.replace(/\.[^.]+$/, '');
  downloadBlob(
    new Blob([csvContent], { type: 'text/csv;charset=utf-8;' }),
    `${baseName}_top6.csv`
  );
}

/**
 * Exporta la clasificación Top 6 a un archivo JSON estructurado.
 */
export function exportTopSixToJson(result: ExtractionResult) {
  const payload = {
    archivoOrigen: result.fileName,
    formato: result.formatCategory,
    procesadoEn: result.processedAt,
    reglaAplicada: 'Top 6 primeros puestos (7º en adelante descartados)',
    clasificacionComputada: result.topSix.map((item) => ({
      puesto: item.rank,
      etiqueta: item.rankLabel,
      participante: item.name,
      datoAdicional: item.extraInfo || null,
    })),
    totalDescartados: result.discarded.length,
  };

  const baseName = result.fileName.replace(/\.[^.]+$/, '');
  downloadBlob(
    new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
    `${baseName}_top6.json`
  );
}

/**
 * Copia los 6 primeros puestos al portapapeles en formato legible.
 */
export async function copyTopSixToClipboard(result: ExtractionResult): Promise<void> {
  const text = result.topSix
    .map((item) =>
      item.extraInfo
        ? `${item.rankLabel} - ${item.name} (${item.extraInfo})`
        : `${item.rankLabel} - ${item.name}`
    )
    .join('\n');

  await navigator.clipboard.writeText(text);
}
