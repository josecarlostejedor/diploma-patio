import React, { useRef, useState } from 'react';
import { Upload, FileSpreadsheet, FileText, Image as ImageIcon, Database, AlertCircle } from 'lucide-react';
import { ExtractionProgress } from '../types/tournament';

interface DropZoneProps {
  onFileSelected: (file: File) => void;
  isProcessing: boolean;
  progress: ExtractionProgress | null;
  errorMessage: string | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
}

const ACCEPTED_EXTENSIONS =
  '.jpg,.jpeg,.png,.webp,.bmp,.gif,.docx,.csv,.tsv,.xlsx,.xls,.ods,.json,.sql';

export const DropZone: React.FC<DropZoneProps> = ({
  onFileSelected,
  isProcessing,
  progress,
  errorMessage,
  fileInputRef,
}) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isProcessing) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (isProcessing) return;

    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      onFileSelected(droppedFile);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) {
      onFileSelected(selected);
    }
    e.target.value = '';
  };

  return (
    <section id="extractor" className="space-y-4">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative rounded-xl border transition-colors p-8 text-center ${
          isDragging
            ? 'border-blue-600 bg-blue-50/60'
            : 'border-slate-200 bg-white hover:border-slate-300'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_EXTENSIONS}
          onChange={handleInputChange}
          className="sr-only"
          aria-label="Seleccionar archivo de clasificación del torneo"
        />

        <div className="mx-auto max-w-xl space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
            <Upload className="h-5 w-5" aria-hidden="true" />
          </div>

          <div className="space-y-1.5">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 text-balance">
              Sube la clasificación del torneo para extraer el Top 6
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Arrastra un archivo aquí o selecciónalo desde tu equipo. El sistema identifica
              equipos, jugadores y puestos automáticamente y descarta del 7º puesto en adelante.
            </p>
          </div>

          {isProcessing && progress ? (
            <div className="mx-auto max-w-md space-y-2 pt-2">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>{progress.label}</span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {progress.percent}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full bg-blue-700 transition-all duration-200"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                Seleccionar archivo
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pt-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <ImageIcon className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              JPG, PNG, WEBP (OCR)
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              Word (.docx)
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <FileSpreadsheet className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              Excel y CSV (.xlsx, .csv)
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <Database className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              Bases de datos (.json, .sql)
            </span>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50/70 px-4 py-3 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
          <div>
            <span className="font-medium">Error al procesar el archivo: </span>
            <span>{errorMessage}</span>
          </div>
        </div>
      )}
    </section>
  );
};
