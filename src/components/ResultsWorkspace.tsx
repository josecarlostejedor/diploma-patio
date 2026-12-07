import React, { useMemo, useState } from 'react';
import {
  Award,
  Check,
  Copy,
  Download,
  FileWarning,
  Search,
  Trophy,
} from 'lucide-react';
import { ExtractionResult } from '../types/tournament';
import {
  copyTopSixToClipboard,
  exportTopSixToCsv,
  exportTopSixToJson,
} from '../utils/exportUtils';

interface ResultsWorkspaceProps {
  result: ExtractionResult | null;
  onTriggerUpload: () => void;
}

type AuditTab = 'top6' | 'discarded' | 'raw';

const CATEGORY_LABELS: Record<ExtractionResult['formatCategory'], string> = {
  imagen: 'Imagen (OCR)',
  word: 'Documento Word',
  excel: 'Hoja Excel',
  csv: 'Tabla CSV',
  json: 'Datos JSON',
  sql: 'Script SQL',
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const ResultsWorkspace: React.FC<ResultsWorkspaceProps> = ({
  result,
  onTriggerUpload,
}) => {
  const [activeTab, setActiveTab] = useState<AuditTab>('top6');
  const [searchQuery, setSearchQuery] = useState('');
  const [copied, setCopied] = useState(false);

  const filteredTopSix = useMemo(() => {
    if (!result) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return result.topSix;
    return result.topSix.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.rankLabel.toLowerCase().includes(q) ||
        (item.extraInfo ?? '').toLowerCase().includes(q)
    );
  }, [result, searchQuery]);

  const filteredDiscarded = useMemo(() => {
    if (!result) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return result.discarded;
    return result.discarded.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.rankLabel.toLowerCase().includes(q)
    );
  }, [result, searchQuery]);

  const handleCopy = async () => {
    if (!result || result.topSix.length === 0) return;
    await copyTopSixToClipboard(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!result) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        <div className="mx-auto max-w-md space-y-3">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600">
            <Trophy className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold text-slate-900">
            Todavía no hay resultados cargados
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Sube una imagen de clasificación, un documento Word o una base de datos
            para ver automáticamente los seis primeros puestos computados. También puedes
            usar los archivos de ejemplo en el panel lateral.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onTriggerUpload}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Subir primer archivo
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      {/* Franja de métricas clave (4 celdas planas separadas por divisores finos) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 rounded-xl border border-slate-200 bg-white">
        <div className="p-4">
          <p className="text-xs text-slate-500">Participantes detectados</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {result.totalDetected}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500">Computados (Top 6)</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-emerald-700">
            {result.topSix.length}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500">Descartados (7º en adelante)</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-amber-700">
            {result.discarded.length}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500">Formato procesado</p>
          <p className="mt-1 text-base font-semibold text-slate-900 truncate">
            {CATEGORY_LABELS[result.formatCategory]}
          </p>
        </div>
      </div>

      {/* Advertencias no bloqueantes */}
      {result.warnings.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50/60 px-4 py-3 text-xs text-amber-900 space-y-1">
          {result.warnings.map((warn, idx) => (
            <div key={idx} className="flex items-start gap-2">
              <FileWarning className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
              <span>{warn}</span>
            </div>
          ))}
        </div>
      )}

      {/* Panel principal de clasificación y auditoría */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {/* Cabecera del archivo y metadatos sin píldoras */}
        <div className="flex flex-col gap-4 border-b border-slate-200 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 space-y-1">
            <h2 className="text-base font-semibold text-slate-900 truncate">
              {result.fileName}
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono">{result.fileExtension}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{formatBytes(result.fileSizeBytes)}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">Procesado a las {result.processedAt}</span>
            </div>
          </div>

          {/* Controles de exportación */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              disabled={result.topSix.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                  Copiado
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copiar Top 6
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => exportTopSixToCsv(result)}
              disabled={result.topSix.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Exportar CSV
            </button>
            <button
              type="button"
              onClick={() => exportTopSixToJson(result)}
              disabled={result.topSix.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Exportar JSON
            </button>
            {result.topSix.length > 0 && (
              <a
                href="#diplomas"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
              >
                <Award className="h-3.5 w-3.5" aria-hidden="true" />
                Generar diplomas
              </a>
            )}
          </div>
        </div>

        {/* Barra de pestañas interactivas y buscador */}
        <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50/60 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 self-start">
            <button
              type="button"
              onClick={() => setActiveTab('top6')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'top6'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Clasificación Top 6 ({result.topSix.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('discarded')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'discarded'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Descartados 7º+ ({result.discarded.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('raw')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'raw'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Texto / Datos sin procesar
            </button>
          </div>

          {activeTab !== 'raw' && (
            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filtrar equipo o jugador..."
                className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>
          )}
        </div>

        {/* Contenido de la pestaña activa */}
        {activeTab === 'top6' && (
          <div className="overflow-x-auto">
            {filteredTopSix.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-slate-500">
                {result.topSix.length === 0
                  ? 'No se pudieron extraer puestos válidos en este archivo. Revisa la pestaña "Texto / Datos sin procesar" para inspeccionar el contenido.'
                  : 'Ningún participante coincide con el filtro de búsqueda.'}
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/40 text-xs font-medium text-slate-500">
                    <th className="py-2.5 pl-5 pr-4 w-24">Puesto</th>
                    <th className="py-2.5 px-4">Equipo / Jugador</th>
                    <th className="py-2.5 px-4">Dato adicional</th>
                    <th className="py-2.5 px-4">Origen</th>
                    <th className="py-2.5 pl-4 pr-5 text-right">Estado en torneo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredTopSix.map((entry) => (
                    <tr
                      key={`${entry.rank}-${entry.name}`}
                      className="h-11 hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-2.5 pl-5 pr-4 font-mono font-semibold tabular-nums text-slate-900">
                        {entry.rankLabel}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        {entry.name}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-xs tabular-nums text-slate-600">
                        {entry.extraInfo || '—'}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-500">
                        {entry.sourceRow || '—'}
                      </td>
                      <td className="py-2.5 pl-4 pr-5 text-right text-xs font-medium text-emerald-700">
                        Computado
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {activeTab === 'discarded' && (
          <div className="overflow-x-auto">
            {filteredDiscarded.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-slate-500">
                No hubo participantes descartados en este archivo (6 o menos participantes detectados).
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/40 text-xs font-medium text-slate-500">
                    <th className="py-2.5 pl-5 pr-4 w-24">Puesto</th>
                    <th className="py-2.5 px-4">Equipo / Jugador</th>
                    <th className="py-2.5 px-4">Dato adicional</th>
                    <th className="py-2.5 pl-4 pr-5 text-right">Regla aplicada</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredDiscarded.map((entry) => (
                    <tr
                      key={`disc-${entry.rank}-${entry.name}`}
                      className="h-11 hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-2.5 pl-5 pr-4 font-mono tabular-nums text-slate-500">
                        {entry.rankLabel}
                      </td>
                      <td className="py-2.5 px-4 text-slate-700">{entry.name}</td>
                      <td className="py-2.5 px-4 font-mono text-xs tabular-nums text-slate-500">
                        {entry.extraInfo || '—'}
                      </td>
                      <td className="py-2.5 pl-4 pr-5 text-right text-xs font-medium text-amber-700">
                        Descartado automáticamente (7º+)
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {activeTab === 'raw' && (
          <div className="p-5 space-y-4">
            {result.imagePreviewUrl && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-600">
                  Vista previa de la imagen analizada
                </p>
                <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50 p-2">
                  <img
                    src={result.imagePreviewUrl}
                    alt={`Vista previa de ${result.fileName}`}
                    referrerPolicy="no-referrer"
                    className="max-h-72 w-auto rounded object-contain mx-auto"
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-600">
                Contenido textual extraído antes del filtrado Top 6
              </p>
              <pre className="max-h-80 overflow-auto rounded-lg border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
                {result.rawPreview}
              </pre>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
