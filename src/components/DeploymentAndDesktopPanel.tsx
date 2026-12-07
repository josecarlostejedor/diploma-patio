import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

const ELECTRON_MAIN_CODE = `const { app, BrowserWindow } = require('electron');
const path = require('path');

function crearVentana() {
  const win = new BrowserWindow({
    width: 1280,
    height: 840,
    title: 'Diploma PATIO',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Carga la compilación estática de Vite (carpeta dist/)
  win.loadFile(path.join(__dirname, '../dist/index.html'));
}

app.whenReady().then(crearVentana);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});`;

export const DeploymentAndDesktopPanel: React.FC = () => {
  const [copiedElectron, setCopiedElectron] = useState(false);

  const handleCopyElectron = async () => {
    await navigator.clipboard.writeText(ELECTRON_MAIN_CODE);
    setCopiedElectron(true);
    setTimeout(() => setCopiedElectron(false), 2000);
  };

  return (
    <div className="space-y-10 pt-4 border-t border-slate-200">
      {/* Sección: Reglas de negocio */}
      <section id="reglas" className="space-y-4 scroll-mt-20">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">
            01. Reglas de negocio y arquitectura de extracción
          </h2>
          <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">
            Todo el procesamiento ocurre localmente en el navegador sin enviar archivos a
            servidores externos. Esto permite desplegar la aplicación como sitio estático en
            Vercel y empaquetarla sin conexión en Electron.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200 rounded-xl border border-slate-200 bg-white">
          <div className="p-5 space-y-1.5">
            <h3 className="text-sm font-semibold text-slate-900">
              Cómputo exclusivo Top 6
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Los participantes se ordenan por su puesto ordinal (1º, 2º, 3º...). Solo
              computan oficialmente los puestos del 1º al 6º.
            </p>
          </div>
          <div className="p-5 space-y-1.5">
            <h3 className="text-sm font-semibold text-slate-900">
              Descarte automático (7º+)
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Cualquier equipo o jugador a partir del 7º puesto se excluye automáticamente del
              cómputo oficial y pasa a la pestaña de auditoría de descartados.
            </p>
          </div>
          <div className="p-5 space-y-1.5">
            <h3 className="text-sm font-semibold text-slate-900">
              Motores por formato
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Tesseract.js aplica OCR en imágenes (JPG, PNG, WEBP), mammoth.js lee tablas y
              párrafos Word (.docx), SheetJS procesa Excel/CSV y el parser nativo lee JSON y
              sentencias SQL.
            </p>
          </div>
        </div>
      </section>

      {/* Sección: Despliegue en GitHub y Vercel */}
      <section id="despliegue" className="space-y-4 scroll-mt-20">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">
            02. Despliegue paso a paso en GitHub y Vercel
          </h2>
          <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">
            Al ser una aplicación cliente SPA compilada con Vite, Vercel la detecta y
            despliega automáticamente en segundos.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Subir el proyecto a GitHub
            </h3>
            <ol className="space-y-2 text-xs text-slate-600 list-decimal pl-4 leading-relaxed">
              <li>
                Crea un repositorio nuevo vacío en GitHub (por ejemplo,{' '}
                <span className="font-mono text-slate-800">clasificador-top6</span>).
              </li>
              <li>
                Inicializa Git en la carpeta del proyecto y realiza el primer commit:
                <pre className="mt-1.5 overflow-x-auto rounded-lg bg-slate-950 p-3 font-mono text-xs text-slate-100">
{`git init
git add .
git commit -m "Versión inicial Diploma PATIO"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/clasificador-top6.git
git push -u origin main`}
                </pre>
              </li>
            </ol>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Desplegar en Vercel desde GitHub
            </h3>
            <ol className="space-y-2 text-xs text-slate-600 list-decimal pl-4 leading-relaxed">
              <li>
                Inicia sesión en <span className="font-medium text-slate-900">vercel.com</span>{' '}
                con tu cuenta de GitHub y pulsa <span className="font-medium">Add New Project</span>.
              </li>
              <li>
                Importa el repositorio <span className="font-mono text-slate-800">clasificador-top6</span>.
              </li>
              <li>
                Verifica la configuración de compilación: Framework{' '}
                <span className="font-mono text-slate-800">Vite</span>, Build Command{' '}
                <span className="font-mono text-slate-800">npm run build</span> y Output
                Directory <span className="font-mono text-slate-800">dist</span>.
              </li>
              <li>
                Pulsa <span className="font-medium">Deploy</span>. Cada nuevo{' '}
                <span className="font-mono text-slate-800">git push</span> actualizará la URL en
                producción automáticamente.
              </li>
            </ol>
          </div>
        </div>
      </section>

      {/* Sección: Versión de escritorio con Electron */}
      <section id="escritorio" className="space-y-4 scroll-mt-20 pb-8">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">
            03. Conversión a aplicación de escritorio (Electron)
          </h2>
          <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">
            Puedes empaquetar esta misma interfaz para Windows (.exe), macOS (.dmg) y Linux
            (.AppImage) sin reescribir la lógica de extracción.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <ol className="space-y-2 text-xs text-slate-600 list-decimal pl-4 leading-relaxed">
            <li>
              Instala Electron y el empaquetador como dependencias de desarrollo:{' '}
              <span className="font-mono text-slate-900">
                npm install -D electron electron-builder
              </span>
            </li>
            <li>
              Configura <span className="font-mono text-slate-900">base: './'</span> en{' '}
              <span className="font-mono text-slate-900">vite.config.ts</span> para que las
              rutas relativas funcionen al abrir{' '}
              <span className="font-mono text-slate-900">dist/index.html</span> desde disco.
            </li>
            <li>
              Añade <span className="font-mono text-slate-900">"main": "electron/main.cjs"</span>{' '}
              y el script{' '}
              <span className="font-mono text-slate-900">
                "desktop:build": "npm run build && electron-builder"
              </span>{' '}
              en <span className="font-mono text-slate-900">package.json</span>.
            </li>
          </ol>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-medium text-slate-700">
                electron/main.cjs
              </span>
              <button
                type="button"
                onClick={handleCopyElectron}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                {copiedElectron ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copiar código
                  </>
                )}
              </button>
            </div>
            <pre className="overflow-x-auto rounded-lg bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
              {ELECTRON_MAIN_CODE}
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
};
