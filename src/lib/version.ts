// Lectura de la última versión publicada en GitHub. Sin dependencias del móvil.
export type Version = {
  version: string;
  novedades: string;
  url: string;
  tamano: number;
  sha256: string;
};

const ARCHIVO = 'simpleGym.apk';

// Por números: 1.10.0 es posterior a 1.9.0.
export function esPosterior(version: string, instalada: string): boolean {
  const a = version.split('.').map(Number);
  const b = instalada.split('.').map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const diferencia = (a[i] ?? 0) - (b[i] ?? 0);
    if (diferencia !== 0) return diferencia > 0;
  }
  return false;
}

function objeto(dato: unknown): Record<string, unknown> {
  if (typeof dato !== 'object' || dato === null) throw new Error('Respuesta no válida');
  return dato as Record<string, unknown>;
}

/** Lee la respuesta de `releases/latest`. Lanza si le falta algo o no es lo esperado. */
export function leerPublicada(dato: unknown): Version {
  const { tag_name, body, assets } = objeto(dato);
  const version = typeof tag_name === 'string' ? /^v(\d+\.\d+\.\d+)$/.exec(tag_name)?.[1] : null;
  if (!version || !Array.isArray(assets)) throw new Error('Respuesta no válida');
  const apk = objeto(assets.find((a) => objeto(a).name === ARCHIVO));
  const { browser_download_url: url, size, digest } = apk;
  const sha256 =
    typeof digest === 'string' ? /^sha256:([0-9a-f]{64})$/i.exec(digest)?.[1] : null;
  if (
    typeof url !== 'string' ||
    !url.startsWith('https://') ||
    typeof size !== 'number' ||
    !Number.isSafeInteger(size) ||
    size <= 0 ||
    !sha256
  ) {
    throw new Error('Respuesta no válida');
  }
  return { version, novedades: typeof body === 'string' ? body : '', url, tamano: size, sha256 };
}
