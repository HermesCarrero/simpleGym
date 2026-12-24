// Sin dependencias del móvil, para poder comprobarlo.
import { avataresUsuario, coloresUsuario, type AvatarUsuario, type ColorUsuario } from '../theme';
import type { CambioSerie, Exportacion, Serie } from './entrenamientos';
import { limpiarNombre, normalizarNombre } from './normalizar';

export type ResultadoValidacion =
  | { ok: true; datos: Exportacion }
  | { ok: false; error: 'noValido' | 'versionNueva' };

// Repeticiones: entero de 0 a 999. Peso: de 0 a 9999 con dos decimales como mucho.
export function enRango(cambio: CambioSerie): boolean {
  if ('repeticiones' in cambio) {
    const r = cambio.repeticiones;
    return r === null || (Number.isInteger(r) && r >= 0 && r <= 999);
  }
  const p = cambio.peso;
  // Redondear y comparar: multiplicar por 100 y mirar si es entero falla con 72.35.
  return p === null || (p >= 0 && p <= 9999 && Math.round(p * 100) / 100 === p);
}

function exigir(condicion: boolean): asserts condicion {
  if (!condicion) {
    throw new Error('Archivo no válido.');
  }
}

function objeto(valor: unknown): Record<string, unknown> {
  exigir(typeof valor === 'object' && valor !== null && !Array.isArray(valor));
  return valor as Record<string, unknown>;
}

function lista(valor: unknown): unknown[] {
  exigir(Array.isArray(valor));
  return valor;
}

function nombre(valor: unknown, maximo: number): string {
  exigir(typeof valor === 'string');
  const limpio = limpiarNombre(valor);
  exigir(limpio.length > 0 && limpio.length <= maximo);
  return limpio;
}

// Segundos de descanso: de 1 segundo a 99:59.
function descanso(valor: unknown): number {
  exigir(typeof valor === 'number' && Number.isInteger(valor) && valor >= 1 && valor <= 5999);
  return valor;
}

// ISO en UTC tal como la escribe toISOString; una fecha que no existe no coincide.
function fecha(valor: string): boolean {
  return valor.length === 24 && new Date(valor).toISOString() === valor;
}

function datoDeSerie(valor: unknown): number | null {
  exigir(valor === null || typeof valor === 'number');
  return valor;
}

// Comprueba que cada ID sea un UUID y no se repita entre las de su tipo.
function ids(): (valor: unknown) => string {
  const usadas = new Set<string>();
  return (valor) => {
    exigir(
      typeof valor === 'string' &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(valor) &&
        !usadas.has(valor)
    );
    usadas.add(valor);
    return valor;
  };
}

// Copia campo a campo: lo que sobre en el archivo no pasa.
function leer(archivo: Record<string, unknown>): Exportacion {
  const usuario = objeto(archivo.usuario);
  const { color, avatar, ultimoCambio } = usuario;
  exigir(typeof color === 'string' && Object.hasOwn(coloresUsuario, color));
  exigir(typeof ultimoCambio === 'string' && fecha(ultimoCambio));

  const idEjercicio = ids();
  const nombres = new Set<string>();
  const ejercicios = lista(archivo.ejercicios).map((valor) => {
    const ejercicio = objeto(valor);
    const limpio = nombre(ejercicio.nombre, 40);
    const normalizado = normalizarNombre(limpio);
    exigir(!nombres.has(normalizado));
    nombres.add(normalizado);
    return { id: idEjercicio(ejercicio.id), nombre: limpio };
  });
  const registrados = new Set(ejercicios.map(({ id }) => id));

  const idEntrenamiento = ids();
  const idDelEntrenamiento = ids();
  const idSerie = ids();
  const entrenamientos = lista(archivo.entrenamientos).map((valor) => {
    const entrenamiento = objeto(valor);
    const { inicio } = entrenamiento;
    exigir(typeof inicio === 'string' && fecha(`${inicio}.000Z`));
    const suyos = new Set<string>();
    const hechos = lista(entrenamiento.ejercicios).map((elemento) => {
      const hecho = objeto(elemento);
      const { ejercicioId } = hecho;
      exigir(
        typeof ejercicioId === 'string' &&
          registrados.has(ejercicioId) &&
          !suyos.has(ejercicioId)
      );
      suyos.add(ejercicioId);
      const series: Serie[] = lista(hecho.series).map((fila, posicion) => {
        const serie = objeto(fila);
        const repeticiones = datoDeSerie(serie.repeticiones);
        const peso = datoDeSerie(serie.peso);
        exigir(serie.numero === posicion + 1);
        exigir(repeticiones !== null || peso !== null);
        exigir(enRango({ repeticiones }) && enRango({ peso }));
        return { id: idSerie(serie.id), numero: posicion + 1, repeticiones, peso };
      });
      exigir(series.length > 0);
      return { id: idDelEntrenamiento(hecho.id), ejercicioId, series };
    });
    exigir(hechos.length > 0);
    return {
      id: idEntrenamiento(entrenamiento.id),
      inicio,
      descansoSegundos: descanso(entrenamiento.descansoSegundos),
      ejercicios: hechos,
    };
  });

  return {
    app: 'simpleGym',
    version: 1,
    usuario: {
      id: ids()(usuario.id),
      nombre: nombre(usuario.nombre, 30),
      color: color as ColorUsuario,
      // Opcional: si falta o no se conoce, se importa sin avatar.
      avatar:
        typeof avatar === 'string' && Object.hasOwn(avataresUsuario, avatar)
          ? (avatar as AvatarUsuario)
          : null,
      descansoSegundos: descanso(usuario.descansoSegundos),
      ultimoCambio,
    },
    ejercicios,
    entrenamientos,
  };
}

export function validarExportacion(texto: string): ResultadoValidacion {
  try {
    const archivo = objeto(JSON.parse(texto));
    exigir(archivo.app === 'simpleGym');
    const { version } = archivo;
    if (typeof version === 'number' && Number.isInteger(version) && version > 1) {
      return { ok: false, error: 'versionNueva' };
    }
    exigir(version === 1);
    return { ok: true, datos: leer(archivo) };
  } catch {
    return { ok: false, error: 'noValido' };
  }
}
