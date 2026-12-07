import React, { useEffect, useRef, useState } from 'react';
import { Award, Download, FileDown, FileText, ImagePlus, Trash2 } from 'lucide-react';
import {
  CompetitionType,
  DiplomaConfig,
  ParticipantEntry,
} from '../types/tournament';
import {
  COMPETITIONS,
  GENERIC_DEFAULT_TEXT_TEMPLATE,
  downloadSingleDiplomaPng,
  renderDiplomaToCanvas,
} from '../utils/diplomaRenderer';
import { downloadDiplomasAsWord } from '../utils/diplomaWordExporter';
import { downloadDiplomasAsPdf } from '../utils/diplomaPdfExporter';

interface DiplomaStudioProps {
  topSix: ParticipantEntry[];
  competition: CompetitionType;
  onCompetitionChange: (comp: CompetitionType) => void;
}

const LOGO_STORAGE_KEY = 'ies_lucia_medrano_logo_dataurl';

const FALLBACK_PREVIEW_PARTICIPANT: ParticipantEntry = {
  rank: 1,
  rankLabel: '1º',
  name: 'Equipo Ejemplo IES Lucía de Medrano',
  extraInfo: '38 pts',
};

export const DiplomaStudio: React.FC<DiplomaStudioProps> = ({
  topSix,
  competition,
  onCompetitionChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(() => {
    try {
      return localStorage.getItem(LOGO_STORAGE_KEY);
    } catch {
      return null;
    }
  });

  const [institutionName, setInstitutionName] = useState('IES Lucía de Medrano');
  const [eventSubtitle, setEventSubtitle] = useState(
    'Recreos Activos · Proyecto PATIO'
  );
  const [dateText, setDateText] = useState(() =>
    new Date().toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  );
  const [signerLeft, setSignerLeft] = useState('Dpto. de Educación Física');
  const [signerRight, setSignerRight] = useState('Dirección del Centro');

  const [genericActivity, setGenericActivity] = useState(
    'Semana Cultural del Centro'
  );
  const [genericIncludeRank, setGenericIncludeRank] = useState(false);
  const [genericCustomText, setGenericCustomText] = useState('');
  const [genericManualNames, setGenericManualNames] = useState('');
  const [configTab, setConfigTab] = useState<'general' | 'generico'>(
    competition === 'generico' ? 'generico' : 'general'
  );

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isExporting, setIsExporting] = useState(false);

  const manualGenericParticipants: ParticipantEntry[] =
    competition === 'generico'
      ? genericManualNames
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter((line) => line.length >= 2)
          .slice(0, 6)
          .map((name, idx) => ({
            rank: idx + 1,
            rankLabel: `${idx + 1}º`,
            name,
          }))
      : [];

  const hasExtractedWinners = topSix.length > 0;
  const hasBatchParticipants =
    hasExtractedWinners || manualGenericParticipants.length > 0;
  const activeList =
    manualGenericParticipants.length > 0
      ? manualGenericParticipants
      : hasExtractedWinners
        ? topSix
        : [FALLBACK_PREVIEW_PARTICIPANT];
  const safeIndex = Math.min(selectedIndex, activeList.length - 1);
  const activeParticipant = activeList[safeIndex];

  const config: DiplomaConfig = {
    competition,
    institutionName,
    eventSubtitle,
    dateText,
    signerLeft,
    signerRight,
    logoDataUrl,
    genericActivity,
    genericIncludeRank,
    genericCustomText,
  };

  useEffect(() => {
    setSelectedIndex(0);
  }, [topSix, manualGenericParticipants.length]);

  useEffect(() => {
    if (competition === 'generico') {
      setConfigTab('generico');
    }
  }, [competition]);

  useEffect(() => {
    let cancelled = false;
    const draw = async () => {
      if (!canvasRef.current || !activeParticipant) return;
      await renderDiplomaToCanvas(canvasRef.current, config, activeParticipant);
      if (cancelled) return;
    };
    draw();
    return () => {
      cancelled = true;
    };
  }, [
    competition,
    institutionName,
    eventSubtitle,
    dateText,
    signerLeft,
    signerRight,
    logoDataUrl,
    genericActivity,
    genericIncludeRank,
    genericCustomText,
    activeParticipant,
  ]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : null;
      if (result) {
        setLogoDataUrl(result);
        try {
          localStorage.setItem(LOGO_STORAGE_KEY, result);
        } catch {
          // Ignorar si supera la cuota de almacenamiento local
        }
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemoveLogo = () => {
    setLogoDataUrl(null);
    try {
      localStorage.removeItem(LOGO_STORAGE_KEY);
    } catch {
      // Ignorar
    }
  };

  const getSafeSlug = (name: string) =>
    name
      .toLowerCase()
      .replace(/[^a-z0-9áéíóúñ]+/gi, '_')
      .replace(/^_|_$/g, '');

  const handleDownloadCurrentPdf = async () => {
    if (!activeParticipant) return;
    setIsExporting(true);
    try {
      await downloadDiplomasAsPdf(
        config,
        [activeParticipant],
        `${activeParticipant.rank}_${getSafeSlug(activeParticipant.name)}`
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadAllSixPdf = async () => {
    if (!hasBatchParticipants) return;
    setIsExporting(true);
    try {
      await downloadDiplomasAsPdf(config, activeList, 'top6_a4_apaisado');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadCurrentWord = async () => {
    if (!activeParticipant) return;
    setIsExporting(true);
    try {
      await downloadDiplomasAsWord(
        config,
        [activeParticipant],
        `${activeParticipant.rank}_${getSafeSlug(activeParticipant.name)}`
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadAllSixWord = async () => {
    if (!hasBatchParticipants) return;
    setIsExporting(true);
    try {
      await downloadDiplomasAsWord(config, activeList, 'top6_completo');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadCurrentPng = async () => {
    if (!activeParticipant) return;
    await downloadSingleDiplomaPng(config, activeParticipant);
  };

  const competitionList = Object.values(COMPETITIONS);

  return (
    <section id="diplomas" className="space-y-6 pt-4 border-t border-slate-200 scroll-mt-20">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">
            Generador de Diplomas Top 6 (PDF A4 apaisado y Word)
          </h2>
          <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">
            Elige la competición, sube una sola vez la imagen del IES Lucía de Medrano y
            descarga los diplomas en PDF A4 apaisado idéntico a la vista previa o en Word
            (.docx).
          </p>
        </div>

        {!hasExtractedWinners && (
          <span className="text-xs text-slate-500">
            Vista previa de plantilla · Sube una clasificación para rellenar el Top 6
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Columna izquierda: selector de competición, carga del logo del centro y textos */}
        <div className="xl:col-span-5 space-y-5 rounded-xl border border-slate-200 bg-white p-5">
          {/* Paso 1: Elegir competición A, B, C o D */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-slate-900">
              1. Seleccionar competición o diploma
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {competitionList.map((comp) => {
                const isSelected = competition === comp.id;
                return (
                  <button
                    key={comp.id}
                    type="button"
                    onClick={() => {
                      onCompetitionChange(comp.id);
                      if (comp.id === 'generico') setConfigTab('generico');
                    }}
                    className={`group text-left rounded-lg border overflow-hidden transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-blue-700 bg-blue-50/50'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="aspect-[4/3] w-full bg-slate-100 overflow-hidden">
                      <img
                        src={comp.backgroundUrl}
                        alt={`Fondo de diploma para ${comp.label}`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="px-2.5 py-2">
                      <p
                        className={`text-xs font-semibold truncate ${
                          isSelected ? 'text-blue-800' : 'text-slate-900'
                        }`}
                      >
                        {comp.code}) {comp.label}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Paso 2: Subir imagen del IES Lucía de Medrano */}
          <div className="space-y-2.5 border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-900">
                2. Imagen / Escudo del IES Lucía de Medrano
              </p>
              {logoDataUrl && (
                <button
                  type="button"
                  onClick={handleRemoveLogo}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-700 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  Quitar
                </button>
              )}
            </div>

            <input
              ref={logoInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={handleLogoUpload}
              className="sr-only"
              aria-label="Subir logotipo o imagen del IES Lucía de Medrano"
            />

            <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/60 p-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-white">
                {logoDataUrl ? (
                  <img
                    src={logoDataUrl}
                    alt="Escudo del IES Lucía de Medrano"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain p-1"
                  />
                ) : (
                  <ImagePlus className="h-5 w-5 text-slate-400" aria-hidden="true" />
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-xs font-medium text-slate-800 truncate">
                  {logoDataUrl
                    ? 'Imagen cargada y guardada localmente'
                    : 'Sube el logotipo del centro (PNG o JPG)'}
                </p>
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                  {logoDataUrl ? 'Cambiar imagen del IES' : 'Subir imagen del IES'}
                </button>
              </div>
            </div>
          </div>

          {/* Paso 3: Pestañas de configuración (Datos generales / Actividad genérica D) */}
          <div className="space-y-3 border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-900">
                3. Datos y actividad del diploma
              </p>
            </div>

            <div className="inline-flex w-full rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setConfigTab('general')}
                className={`flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  configTab === 'general'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Datos institucionales
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfigTab('generico');
                  if (competition !== 'generico') {
                    onCompetitionChange('generico');
                  }
                }}
                className={`flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  configTab === 'generico'
                    ? 'bg-white text-amber-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                D) Actividad genérica
              </button>
            </div>

            {configTab === 'generico' ? (
              <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50/40 p-3">
                <label className="block space-y-1 text-xs">
                  <span className="font-medium text-slate-800">
                    Actividad (aparecerá como: PARTICIPACIÓN EN ...)
                  </span>
                  <input
                    type="text"
                    value={genericActivity}
                    onChange={(e) => {
                      setGenericActivity(e.target.value);
                      if (competition !== 'generico') {
                        onCompetitionChange('generico');
                      }
                    }}
                    placeholder="Ej.: Semana Cultural, Taller de Lectura, Olimpiada..."
                    className="w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-amber-600 focus:outline-none"
                  />
                </label>

                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={genericIncludeRank}
                    onChange={(e) => setGenericIncludeRank(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-amber-700 focus:ring-amber-600"
                  />
                  <span>Incluir puesto (1º, 2º...) en el texto del diploma</span>
                </label>

                <div className="space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-800">
                      Texto del diploma (opcional)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setGenericCustomText(
                          genericCustomText.trim() ? '' : GENERIC_DEFAULT_TEXT_TEMPLATE
                        )
                      }
                      className="text-[11px] font-medium text-amber-800 hover:text-amber-950 underline-offset-2 hover:underline cursor-pointer"
                    >
                      {genericCustomText.trim()
                        ? 'Usar texto automático'
                        : 'Cargar texto base para editar'}
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={genericCustomText}
                    onChange={(e) => {
                      setGenericCustomText(e.target.value);
                      if (competition !== 'generico') {
                        onCompetitionChange('generico');
                      }
                    }}
                    placeholder="Deja vacío para usar el texto automático, o redacta el tuyo propio (puedes usar {actividad}, {puesto} y {centro})..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-amber-600 focus:outline-none"
                  />
                </div>

                <label className="block space-y-1 text-xs">
                  <span className="font-medium text-slate-800">
                    Participantes directos (opcional, 1 por línea, hasta 6)
                  </span>
                  <textarea
                    rows={3}
                    value={genericManualNames}
                    onChange={(e) => {
                      setGenericManualNames(e.target.value);
                      if (competition !== 'generico') {
                        onCompetitionChange('generico');
                      }
                    }}
                    placeholder={
                      hasExtractedWinners
                        ? 'Deja vacío para usar los puestos del archivo cargado, o escribe nombres aquí...'
                        : 'Escribe aquí los nombres (uno por línea) o sube un archivo arriba...'
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-amber-600 focus:outline-none"
                  />
                </label>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1 text-xs">
                    <span className="text-slate-600">Centro educativo</span>
                    <input
                      type="text"
                      value={institutionName}
                      onChange={(e) => setInstitutionName(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="text-slate-600">Fecha de emisión</span>
                    <input
                      type="text"
                      value={dateText}
                      onChange={(e) => setDateText(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </label>
                </div>
                <label className="block space-y-1 text-xs">
                  <span className="text-slate-600">Subtítulo del torneo</span>
                  <input
                    type="text"
                    value={eventSubtitle}
                    onChange={(e) => setEventSubtitle(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1 text-xs">
                    <span className="text-slate-600">Firma izquierda</span>
                    <input
                      type="text"
                      value={signerLeft}
                      onChange={(e) => setSignerLeft(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="text-slate-600">Firma derecha</span>
                    <input
                      type="text"
                      value={signerRight}
                      onChange={(e) => setSignerRight(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Columna derecha: selector de ganador Top 6 + vista previa + descargas PDF / Word / PNG */}
        <div className="xl:col-span-7 space-y-4 rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 self-start">
              {activeList.map((entry, idx) => (
                <button
                  key={`${entry.rank}-${entry.name}`}
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    safeIndex === idx
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span className="font-mono tabular-nums">{entry.rankLabel}</span>
                  <span className="ml-1.5 hidden sm:inline max-w-[110px] truncate align-bottom">
                    {entry.name}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {hasBatchParticipants && (
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={handleDownloadAllSixPdf}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Award className="h-3.5 w-3.5" aria-hidden="true" />
                  {isExporting
                    ? 'Generando PDF...'
                    : `Descargar Top ${activeList.length} en PDF (A4 apaisado)`}
                </button>
              )}
              <button
                type="button"
                disabled={isExporting}
                onClick={handleDownloadCurrentPdf}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                PDF individual (A4 apaisado)
              </button>
              {hasBatchParticipants ? (
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={handleDownloadAllSixWord}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  Word Top {activeList.length} (.docx)
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={handleDownloadCurrentWord}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  Word (.docx)
                </button>
              )}
              <button
                type="button"
                onClick={handleDownloadCurrentPng}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                PNG
              </button>
            </div>
          </div>

          {/* Lienzo de vista previa */}
          <div className="diploma-print-area overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
            <canvas
              ref={canvasRef}
              className="block w-full h-auto aspect-[4/3]"
              aria-label={`Diploma para ${activeParticipant.rankLabel} ${activeParticipant.name}`}
            />
          </div>
        </div>
      </div>
    </section>
  );
};
