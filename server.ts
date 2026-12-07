import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface ExtractImageBody {
  imageBase64?: string;
  mimeType?: string;
}

const EXTRACT_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    rawText: {
      type: Type.STRING,
      description: 'Transcripción legible de la tabla o texto detectado en la imagen.',
    },
    participants: {
      type: Type.ARRAY,
      description: 'Lista completa de equipos o jugadores detectados ordenados por puesto.',
      items: {
        type: Type.OBJECT,
        properties: {
          rank: {
            type: Type.INTEGER,
            description: 'Puesto numérico en la clasificación (1, 2, 3...).',
          },
          name: {
            type: Type.STRING,
            description: 'Nombre exacto del equipo o jugador.',
          },
          extraInfo: {
            type: Type.STRING,
            description: 'Puntuación u otro dato relevante (ej. "15 pts"), vacío si no existe.',
          },
        },
        required: ['rank', 'name'],
      },
    },
  },
  required: ['rawText', 'participants'],
};

function isTransientError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return /503|UNAVAILABLE|429|RESOURCE_EXHAUSTED|high demand|timeout|ECONNRESET/i.test(msg);
}

async function generateExtractionWithRetry(
  ai: GoogleGenAI,
  imageBase64: string,
  mimeType: string
) {
  const modelsToTry = ['gemini-4-hydrogen', 'gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
  let lastError: unknown;

  for (let attempt = 0; attempt < modelsToTry.length; attempt++) {
    const model = modelsToTry[attempt];
    try {
      const response = await ai.models.generateContent({
        model,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: imageBase64,
              },
            },
            {
              text:
                'Analiza esta imagen de clasificación de torneo (puede ser una tabla web, captura de pantalla, hoja impresa o cartel). ' +
                'Extrae TODOS los equipos o jugadores visibles con su puesto numérico en la clasificación (1, 2, 3, ..., 7, 8, etc., sin recortar todavía al Top 6). ' +
                'Si la tabla incluye puntos (por ejemplo columna Ptos o Puntos), inclúyelo en extraInfo como "<valor> pts". ' +
                'En rawText incluye una transcripción limpia línea por línea de la tabla detectada.',
            },
          ],
        },
        config: {
          systemInstruction:
            'Eres un extractor de datos de clasificaciones deportivas. Devuelve únicamente los datos reales visibles en la imagen, sin inventar equipos ni puestos.',
          responseMimeType: 'application/json',
          responseSchema: EXTRACT_RESPONSE_SCHEMA,
        },
      });
      return response;
    } catch (err) {
      lastError = err;
      if (!isTransientError(err) || attempt === modelsToTry.length - 1) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
    }
  }

  throw lastError;
}

async function createServer() {
  const app = express();

  app.use(express.json({ limit: '25mb' }));

  app.post('/api/extract-image', async (req: Request, res: Response) => {
    const body = req.body as ExtractImageBody;

    if (!body?.imageBase64 || !body?.mimeType) {
      res.status(400).json({
        error: 'Se requieren imageBase64 y mimeType para analizar la imagen.',
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(501).json({
        code: 'NO_API_KEY',
        error: 'GEMINI_API_KEY no está configurada en el entorno del servidor.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await generateExtractionWithRetry(
        ai,
        body.imageBase64,
        body.mimeType
      );

      const jsonText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(jsonText);
      res.json(parsed);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Error al procesar la imagen con el servicio de análisis visual.';
      res.status(502).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor ejecutándose en http://0.0.0.0:${PORT}`);
  });
}

createServer();
