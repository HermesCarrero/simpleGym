import { NativeModule, requireOptionalNativeModule } from 'expo';
import { File, Paths } from 'expo-file-system';

import { listarUsuariosEnCurso } from '../db';
import { esPosterior, leerPublicada, type Version } from './version';

export type { Version } from './version';

export type Instalacion = 'instalada' | 'rechazada' | 'enCurso';

// modules/actualizador: instala el APK encima de la app. Solo en Android y fuera de Expo Go.
declare class ModuloActualizador extends NativeModule {
  version: string;
  puedeInstalar(): boolean;
  abrirAjuste(): void;
  instalar(ruta: string, sha256: string): Promise<'instalada' | 'rechazada'>;
}

const Actualizador = requireOptionalNativeModule<ModuloActualizador>('Actualizador');

// La variable solo sirve para probar.
const URL_VERSION =
  process.env.EXPO_PUBLIC_URL_VERSION ??
  'https://api.github.com/repos/HermesCarrero/simpleGym/releases/latest';
const LIMITE_MS = 10_000;

/** null donde no hay actualizador (web, Expo Go). */
export const versionInstalada: string | null = Actualizador?.version ?? null;

export function puedeInstalar(): boolean {
  return Actualizador?.puedeInstalar() ?? false;
}

export function abrirAjuste(): void {
  Actualizador?.abrirAjuste();
}

/** null: ya está al día. Lanza si no se puede saber. */
export async function buscarVersion(): Promise<Version | null> {
  if (!versionInstalada) throw new Error('No se puede actualizar en este dispositivo');
  const corte = new AbortController();
  const limite = setTimeout(() => corte.abort(), LIMITE_MS);
  try {
    const respuesta = await fetch(URL_VERSION, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: corte.signal,
    });
    if (!respuesta.ok) throw new Error(`GitHub responde ${respuesta.status}`);
    const publicada = leerPublicada(await respuesta.json());
    return esPosterior(publicada.version, versionInstalada) ? publicada : null;
  } finally {
    clearTimeout(limite);
  }
}

const descarga = () => new File(Paths.cache, 'simpleGym.apk');

/** Quita el APK que haya quedado. Llamar al arrancar; no lanza. */
export function borrarDescarga(): void {
  try {
    const apk = descarga();
    if (apk.exists) apk.delete();
  } catch {
    // Se intentará en el siguiente arranque.
  }
}

async function hayEntrenamientoEnCurso(): Promise<boolean> {
  return (await listarUsuariosEnCurso()).length > 0;
}

let enMarcha = false;

// La instalación cierra la app: con un entrenamiento en curso no se hace.
export async function descargarEInstalar(
  version: Version,
  onProgreso: (parte: number) => void
): Promise<Instalacion> {
  if (!Actualizador) throw new Error('No se puede actualizar en este dispositivo');
  if (enMarcha) throw new Error('Ya hay una actualización en marcha');
  enMarcha = true;
  try {
    if (await hayEntrenamientoEnCurso()) return 'enCurso';
    const apk = await File.downloadFileAsync(version.url, descarga(), {
      idempotent: true,
      onProgress: ({ bytesWritten }) => onProgreso(Math.min(bytesWritten / version.tamano, 1)),
    });
    if (await hayEntrenamientoEnCurso()) return 'enCurso';
    return await Actualizador.instalar(apk.uri, version.sha256);
  } finally {
    // Instalado o no, la sesión de Android ya tiene su copia.
    borrarDescarga();
    enMarcha = false;
  }
}
