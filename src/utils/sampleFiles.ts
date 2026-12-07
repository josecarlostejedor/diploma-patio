import * as XLSX from 'xlsx';

/**
 * Genera archivos reales en memoria (File) para probar cada flujo de extracción
 * con más de 6 participantes y verificar el descarte automático (7º en adelante).
 */

export function createSampleCsvFile(): File {
  const csv = [
    'Puesto,Equipo,Puntos',
    '1º,Halcones de Madrid,38',
    '2º,Atlético Norte,34',
    '3º,Dragones FC,31',
    '4º,Fénix Esports,27',
    '5º,Lobos del Sur,24',
    '6º,Titans Club,21',
    '7º,Estrella Roja,17',
    '8º,Rayo Valiente,14',
    '9º,Cóndor CF,10',
    '10º,Brisa Marina,6',
  ].join('\n');

  return new File([csv], 'torneo_primavera_10_equipos.csv', { type: 'text/csv' });
}

export function createSampleExcelFile(): File {
  const rows = [
    ['Posición', 'Jugador / Equipo', 'Puntuación'],
    [1, 'Valeria Gómez', 980],
    [2, 'Mateo Ríos', 945],
    [3, 'Sofía Navarro', 910],
    [4, 'Lucas Herrera', 880],
    [5, 'Carmen Vega', 845],
    [6, 'Daniel Ortiz', 810],
    [7, 'Elena Castro', 775],
    [8, 'Hugo Morales', 720],
  ];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Clasificacion');
  const buffer = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });

  return new File([buffer], 'clasificacion_individual.xlsx', {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

export function createSampleSqlFile(): File {
  const sql = `-- Exportación SQL del Campeonato Regional
CREATE TABLE clasificacion_torneo (
  id INT PRIMARY KEY,
  puesto INT NOT NULL,
  equipo VARCHAR(100) NOT NULL,
  puntos INT NOT NULL
);

INSERT INTO clasificacion_torneo (id, puesto, equipo, puntos) VALUES
(101, 1, 'Cuervos Negros', 45),
(102, 2, 'Sporting Sierra', 41),
(103, 3, 'Unión Central', 37),
(104, 4, 'Real Levante', 33),
(105, 5, 'Deportivo Costa', 29),
(106, 6, 'Vanguardia FC', 25),
(107, 7, 'Olímpico Oeste', 20),
(108, 8, 'Juventud Atlántica', 15),
(109, 9, 'Guerreros del Valle', 11);
`;
  return new File([sql], 'campeonato_regional.sql', { type: 'application/sql' });
}

export function createSampleJsonFile(): File {
  const payload = {
    torneo: 'Copa Ibérica 2026',
    clasificacion: [
      { puesto: 1, equipo: 'Norteño Gaming', puntos: 120 },
      { puesto: 2, equipo: 'Iberia Pro', puntos: 112 },
      { puesto: 3, equipo: 'Lince Team', puntos: 105 },
      { puesto: 4, equipo: 'Delta Squad', puntos: 98 },
      { puesto: 5, equipo: 'Titán Rojo', puntos: 90 },
      { puesto: 6, equipo: 'Albatros', puntos: 84 },
      { puesto: 7, equipo: 'Sombra Gris', puntos: 76 },
      { puesto: 8, equipo: 'Vértice Club', puntos: 65 },
    ],
  };

  return new File([JSON.stringify(payload, null, 2)], 'copa_iberica.json', {
    type: 'application/json',
  });
}

/**
 * Dibuja una imagen PNG nítida en un <canvas> HTML5 con 8 equipos
 * para probar el motor OCR Tesseract.js de forma 100% real.
 */
export async function createSampleImageFile(): Promise<File> {
  const canvas = document.createElement('canvas');
  canvas.width = 920;
  canvas.height = 580;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('No se pudo inicializar el lienzo para generar la imagen de prueba.');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 28px Arial, sans-serif';
  ctx.fillText('CLASIFICACION FINAL TORNEO', 48, 58);

  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(48, 78);
  ctx.lineTo(872, 78);
  ctx.stroke();

  const lines = [
    '1. Real Valencia - 54 pts',
    '2. Sporting Norte - 49 pts',
    '3. Halcones FC - 44 pts',
    '4. Atletico Sur - 39 pts',
    '5. Union Deportiva - 35 pts',
    '6. Tigres Blancos - 31 pts',
    '7. Estrella Azul - 26 pts',
    '8. Huracan Oeste - 19 pts',
  ];

  ctx.font = '26px Arial, sans-serif';
  lines.forEach((text, i) => {
    ctx.fillStyle = '#1E293B';
    ctx.fillText(text, 54, 130 + i * 52);
  });

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error('No se pudo exportar la imagen PNG de prueba.'));
    }, 'image/png');
  });

  return new File([blob], 'tabla_clasificacion_ocr.png', { type: 'image/png' });
}
