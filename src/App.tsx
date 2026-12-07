import React, { useRef, useState } from 'react';
import { FileSpreadsheet, FileText, Image as ImageIcon, Database, Trash2 } from 'lucide-react';
import {
  CompetitionType,
  ExtractionProgress,
  ExtractionResult,
} from './types/tournament';
import { processTournamentFile } from './utils/fileProcessor';
import {
  createSampleCsvFile,
  createSampleExcelFile,
  createSampleImageFile,
  createSampleJsonFile,
  createSampleSqlFile,
} from './utils/sampleFiles';
import { COMPETITIONS } from './utils/diplomaRenderer';
import { DropZone } from './components/DropZone';
import { ResultsWorkspace } from './components/ResultsWorkspace';
import { DiplomaStudio } from './components/DiplomaStudio';
import { DeploymentAndDesktopPanel } from './components/DeploymentAndDesktopPanel';

export default function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [history, setHistory] = useState<ExtractionResult[]>([]);
  const [activeResultId, setActiveResultId] = useState<string | null>(null);
  const [competition, setCompetition] = useState<CompetitionType>('ajedrez');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<ExtractionProgress | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const activeResult =
    history.find((item) => item.id === activeResultId) ?? history[0] ?? null;

  const handleFileProcess = async (file: File) => {
    setErrorMessage(null);
    setIsProcessing(true);
    setProgress({
      stage: 'reading',
      label: `Iniciando lectura de ${file.name}...`,
      percent: 5,
    });

    try {
      const result = await processTournamentFile(file, (p) => setProgress(p));
      setHistory((prev) => [result, ...prev]);
      setActiveResultId(result.id);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Ocurrió un error inesperado al analizar el archivo.';
      setErrorMessage(msg);
    } finally {
      setIsProcessing(false);
      setProgress(null);
    }
  };

  const handleRunSample = async (
    sampleType: 'csv' | 'xlsx' | 'json' | 'sql' | 'imagen'
  ) => {
    if (isProcessing) return;
    let file: File;
    if (sampleType === 'csv') file = createSampleCsvFile();
    else if (sampleType === 'xlsx') file = createSampleExcelFile();
    else if (sampleType === 'json') file = createSampleJsonFile();
    else if (sampleType === 'sql') file = createSampleSqlFile();
    else file = await createSampleImageFile();

    await handleFileProcess(file);
  };

  const handleClearHistory = () => {
    history.forEach((item) => {
      if (item.imagePreviewUrl) {
        URL.revokeObjectURL(item.imagePreviewUrl);
      }
    });
    setHistory([]);
    setActiveResultId(null);
    setErrorMessage(null);
  };

  const competitionOptions = Object.values(COMPETITIONS);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Barra superior: exactamente 3 zonas separadas por gap-8 */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-6 py-3.5">
          {/* Zona 1: Marca en una sola línea */}
          <a
            href="#extractor"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Diploma PATIO
          </a>

          {/* Zona 2: Enlaces de navegación en una sola línea */}
          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#extractor"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Extractor
            </a>
            <a
              href="#diplomas"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Diplomas
            </a>
            <a
              href="#reglas"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Reglas
            </a>
            <a
              href="#despliegue"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Despliegue
            </a>
            <a
              href="#escritorio"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Escritorio
            </a>
          </nav>

          {/* Zona 3: Acción primaria */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isProcessing}
              className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Subir archivo
            </button>
          </div>
        </div>
      </header>

      {/* Lienzo principal con barra lateral + área de trabajo */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col lg:flex-row">
        {/* Barra lateral */}
        <aside className="w-full lg:w-72 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 bg-white p-5 space-y-6">
          {/* Selector rápido de competición */}
          <div className="space-y-2.5">
            <h2 className="text-xs font-semibold text-slate-900">
              Competición activa (Diplomas)
            </h2>
            <div className="space-y-1.5">
              {competitionOptions.map((item) => {
                const active = competition === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCompetition(item.id)}
                    className={`w-full flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-blue-700 bg-blue-50/70 text-blue-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>
                      {item.code}) {item.label}
                    </span>
                    {active && <span className="text-[11px] text-blue-700">Activa</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pruebas instantáneas con archivos reales */}
          <div className="space-y-3 border-t border-slate-200 pt-5">
            <h2 className="text-xs font-semibold text-slate-900">
              Probar con archivos de ejemplo
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Genera un archivo real con 8–10 equipos y comprueba el recorte automático al
              6º puesto.
            </p>
            <div className="grid grid-cols-2 lg:grid-cols-1 gap-1.5">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => handleRunSample('csv')}
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
                <span className="truncate">Torneo CSV (10 equipos)</span>
              </button>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => handleRunSample('xlsx')}
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
                <span className="truncate">Hoja Excel (.xlsx)</span>
              </button>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => handleRunSample('sql')}
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
              >
                <Database className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
                <span className="truncate">Volcado SQL (.sql)</span>
              </button>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => handleRunSample('json')}
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
                <span className="truncate">Datos JSON (.json)</span>
              </button>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => handleRunSample('imagen')}
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
              >
                <ImageIcon className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
                <span className="truncate">Imagen PNG (OCR real)</span>
              </button>
            </div>
          </div>

          {/* Historial de archivos procesados */}
          <div className="space-y-3 border-t border-slate-200 pt-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-slate-900">
                Historial de sesión ({history.length})
              </h2>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearHistory}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-700 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  Limpiar
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <p className="text-xs text-slate-500">
                Los archivos que analices aparecerán aquí para alternar entre ellos.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {history.map((item) => {
                  const isActive = activeResult?.id === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => setActiveResultId(item.id)}
                        className={`w-full rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                          isActive
                            ? 'border-blue-600 bg-blue-50/60 text-slate-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <p className="truncate text-xs font-medium">{item.fileName}</p>
                        <p className="mt-0.5 text-[11px] text-slate-500 font-mono tabular-nums">
                          {item.topSix.length} Top 6 · {item.discarded.length} descartados
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Resumen de compatibilidad */}
          <div className="space-y-2 border-t border-slate-200 pt-5 text-xs text-slate-500">
            <h2 className="font-semibold text-slate-900">Formatos admitidos</h2>
            <p className="leading-relaxed">
              Imágenes (JPG, JPEG, PNG, WEBP), Word (.docx), hojas de cálculo (.xlsx, .xls,
              .csv) y bases de datos (.json, .sql).
            </p>
          </div>
        </aside>

        {/* Área principal */}
        <main className="flex-1 min-w-0 p-6 lg:p-8 space-y-8">
          <DropZone
            onFileSelected={handleFileProcess}
            isProcessing={isProcessing}
            progress={progress}
            errorMessage={errorMessage}
            fileInputRef={fileInputRef}
          />

          <ResultsWorkspace
            result={activeResult}
            onTriggerUpload={() => fileInputRef.current?.click()}
          />

          <DiplomaStudio
            topSix={activeResult?.topSix ?? []}
            competition={competition}
            onCompetitionChange={setCompetition}
          />

          <DeploymentAndDesktopPanel />
        </main>
      </div>

      {/* Pie de página limpio y discreto */}
      <footer className="border-t border-slate-200 bg-white px-6 py-4 text-xs text-slate-500">
        <div className="mx-auto flex max-w-[1440px] flex-col sm:flex-row items-center justify-between gap-2">
          <span>Diploma PATIO · IES Lucía de Medrano</span>
          <span>Regla activa: cómputo exclusivo de puestos 1º a 6º</span>
        </div>
      </footer>
    </div>
  );
}
