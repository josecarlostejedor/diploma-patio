/**
 * Tipos principales para el análisis de clasificaciones, la regla del Top 6
 * y la generación de diplomas por competición.
 */

export type SupportedFormatCategory =
  | 'imagen'
  | 'word'
  | 'excel'
  | 'csv'
  | 'json'
  | 'sql';

export type CompetitionType = 'ajedrez' | 'futbol_sala' | 'tenis_mesa' | 'generico';

export interface CompetitionOption {
  id: CompetitionType;
  code: 'A' | 'B' | 'C' | 'D';
  label: string;
  backgroundUrl: string;
  accentColor: string;
  titleColor: string;
}

export interface DiplomaConfig {
  competition: CompetitionType;
  institutionName: string;
  eventSubtitle: string;
  dateText: string;
  signerLeft: string;
  signerRight: string;
  logoDataUrl: string | null;
  genericActivity?: string;
  genericIncludeRank?: boolean;
  genericCustomText?: string;
}

export interface ParticipantEntry {
  /** Puesto numérico normalizado (1, 2, 3...) */
  rank: number;
  /** Etiqueta ordinal en español (1º, 2º, 3º...) */
  rankLabel: string;
  /** Nombre del equipo o jugador extraído */
  name: string;
  /** Dato adicional opcional (puntos, victorias, tiempo, etc.) */
  extraInfo?: string;
  /** Origen o fila de donde se extrajo el registro */
  sourceRow?: string;
}

export interface ExtractionResult {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  fileExtension: string;
  formatCategory: SupportedFormatCategory;
  processedAt: string;
  /** Solo los 6 primeros puestos computados según la regla de negocio */
  topSix: ParticipantEntry[];
  /** Puestos 7º en adelante descartados automáticamente */
  discarded: ParticipantEntry[];
  /** Total de participantes válidos detectados antes del corte */
  totalDetected: number;
  /** Texto o representación tabular sin procesar para auditoría */
  rawPreview: string;
  /** URL temporal de vista previa si el archivo es una imagen */
  imagePreviewUrl?: string;
  /** Advertencias no bloqueantes durante la extracción */
  warnings: string[];
}

export interface ExtractionProgress {
  stage: 'reading' | 'ocr' | 'parsing' | 'filtering' | 'done';
  label: string;
  percent: number;
}
