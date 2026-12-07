import { jsPDF } from 'jspdf';
import { DiplomaConfig, ParticipantEntry } from '../types/tournament';
import { renderDiplomaToCanvas } from './diplomaRenderer';

/**
 * Genera y descarga un archivo PDF en formato A4 apaisado (297mm x 210mm)
 * renderizando exactamente lo que se muestra en pantalla (sin saltos de línea ni descuadres),
 * con 1 diploma por página para uno o hasta los seis primeros puestos.
 */
export async function downloadDiplomasAsPdf(
  config: DiplomaConfig,
  participants: ParticipantEntry[],
  fileNameSuffix: string
): Promise<void> {
  const topSixOnly = participants.slice(0, 6);
  if (topSixOnly.length === 0) return;

  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  // A4 apaisado = 297mm x 210mm; lienzo 4:3 = 280mm x 210mm centrado horizontalmente
  const pageWidth = 297;
  const pageHeight = 210;
  const drawWidth = 280;
  const drawHeight = 210;
  const offsetX = (pageWidth - drawWidth) / 2;

  const offscreen = document.createElement('canvas');

  for (let i = 0; i < topSixOnly.length; i++) {
    if (i > 0) {
      pdf.addPage('a4', 'landscape');
    }

    await renderDiplomaToCanvas(offscreen, config, topSixOnly[i]);
    const imageData = offscreen.toDataURL('image/png');
    pdf.addImage(imageData, 'PNG', offsetX, 0, drawWidth, drawHeight, undefined, 'FAST');
  }

  const prefix =
    config.competition === 'generico'
      ? 'diploma_generico'
      : `diploma_patio_${config.competition}`;
  pdf.save(`${prefix}_${fileNameSuffix}.pdf`);
}
