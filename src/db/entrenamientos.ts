import { randomUUID } from 'expo-crypto';

import { enCola, marcarCambio } from './conexion';
import { limpiarNombre, normalizarNombre } from './normalizar';
import type { Usuario } from './usuarios';

export type Serie = {
  id: string;
  numero: number;
  repeticiones: number | null;
  peso: number | null;
};
// id: el de entrenamiento_ejercicio, no el del ejercicio registrado.
export type EjercicioEnCurso = { id: string; nombre: string; series: Serie[] };
// inicio: hora local 'YYYY-MM-DDTHH:mm:ss', sin zona.
export type EntrenamientoEnCurso = { id: string; inicio: string; ejercicios: EjercicioEnCurso[] };
export type CambioSerie = { repeticiones: number | null } | { peso: number | null };
export type ResultadoEjercicio = { ok: true } | { ok: false; error: 'vacio' | 'yaEsta' };

// Filas de entrenamiento_ejercicio que el usuario (parámetro) puede modificar.
const EJERCICIOS_EN_CURSO = `SELECT ee.id FROM entrenamiento_ejercicio ee
  JOIN entrenamiento e ON e.id = ee.entrenamiento_id
  WHERE e.usuario_id = ? AND e.estado = 'en_curso'`;

type Fila = {
  entrenamientoId: string;
  inicio: string;
  ejercicioId: string | null;
  nombre: string;
  serieId: string | null;
  numero: number;
  repeticiones: number | null;
  peso: number | null;
};

export function obtenerEntrenamientoEnCurso(
  usuarioId: string
): Promise<EntrenamientoEnCurso | null> {
  return enCola(async (db) => {
    const filas = await db.getAllAsync<Fila>(
      `SELECT e.id AS entrenamientoId, e.inicio, ee.id AS ejercicioId, ej.nombre,
              s.id AS serieId, s.numero, s.repeticiones, s.peso
       FROM entrenamiento e
       LEFT JOIN entrenamiento_ejercicio ee ON ee.entrenamiento_id = e.id
       LEFT JOIN ejercicio ej ON ej.id = ee.ejercicio_id
       LEFT JOIN serie s ON s.entrenamiento_ejercicio_id = ee.id
       WHERE e.usuario_id = ? AND e.estado = 'en_curso'
       ORDER BY ee.orden, ee.id, s.numero`,
      usuarioId
    );
    if (filas.length === 0) {
      return null;
    }
    const ejercicios: EjercicioEnCurso[] = [];
    for (const { ejercicioId, nombre, serieId, numero, repeticiones, peso } of filas) {
      if (ejercicioId === null) {
        continue;
      }
      let ejercicio = ejercicios.at(-1);
      if (ejercicio?.id !== ejercicioId) {
        ejercicio = { id: ejercicioId, nombre, series: [] };
        ejercicios.push(ejercicio);
      }
      if (serieId !== null) {
        ejercicio.series.push({ id: serieId, numero, repeticiones, peso });
      }
    }
    return { id: filas[0].entrenamientoId, inicio: filas[0].inicio, ejercicios };
  });
}

export function listarUsuariosEnCurso(): Promise<Usuario[]> {
  return enCola((db) =>
    db.getAllAsync<Usuario>(
      `SELECT u.id, u.nombre, u.color FROM usuario u
       JOIN entrenamiento e ON e.usuario_id = u.id AND e.estado = 'en_curso'
       ORDER BY u.nombre_normalizado`
    )
  );
}

// Si ya hay uno en curso, se conserva.
export function crearEntrenamiento(usuarioId: string): Promise<void> {
  return enCola(async (db) => {
    await db.runAsync(
      `INSERT INTO entrenamiento (id, usuario_id, inicio, estado)
       VALUES (?, ?, strftime('%Y-%m-%dT%H:%M:%S', 'now', 'localtime'), 'en_curso')
       ON CONFLICT (usuario_id) WHERE estado = 'en_curso' DO NOTHING`,
      randomUUID(),
      usuarioId
    );
  });
}

// Sus ejercicios y series se borran en cascada.
export function descartarEntrenamiento(usuarioId: string, id: string): Promise<void> {
  return enCola(async (db) => {
    await db.runAsync(
      "DELETE FROM entrenamiento WHERE id = ? AND usuario_id = ? AND estado = 'en_curso'",
      id,
      usuarioId
    );
  });
}

export function anadirEjercicio(usuarioId: string, nombre: string): Promise<ResultadoEjercicio> {
  const limpio = limpiarNombre(nombre);
  const normalizado = normalizarNombre(nombre);
  return enCola(async (db) => {
    if (!limpio) {
      return { ok: false, error: 'vacio' };
    }
    let resultado: ResultadoEjercicio = { ok: true };
    await db.withTransactionAsync(async () => {
      const entrenamiento = await db.getFirstAsync<{ id: string }>(
        "SELECT id FROM entrenamiento WHERE usuario_id = ? AND estado = 'en_curso'",
        usuarioId
      );
      if (!entrenamiento) {
        throw new Error('No hay ningún entrenamiento en curso.');
      }
      const registrado = await db.getFirstAsync<{ id: string }>(
        'SELECT id FROM ejercicio WHERE usuario_id = ? AND nombre_normalizado = ?',
        usuarioId,
        normalizado
      );
      const ejercicioId = registrado?.id ?? randomUUID();
      if (!registrado) {
        await db.runAsync(
          'INSERT INTO ejercicio (id, usuario_id, nombre, nombre_normalizado) VALUES (?, ?, ?, ?)',
          ejercicioId,
          usuarioId,
          limpio,
          normalizado
        );
        await marcarCambio(db, usuarioId);
      } else if (
        await db.getFirstAsync(
          'SELECT 1 FROM entrenamiento_ejercicio WHERE entrenamiento_id = ? AND ejercicio_id = ?',
          entrenamiento.id,
          ejercicioId
        )
      ) {
        resultado = { ok: false, error: 'yaEsta' };
        return;
      }
      const id = randomUUID();
      await db.runAsync(
        `INSERT INTO entrenamiento_ejercicio (id, entrenamiento_id, ejercicio_id, orden)
         SELECT ?, ?, ?, COALESCE(MAX(orden), 0) + 1
         FROM entrenamiento_ejercicio WHERE entrenamiento_id = ?`,
        id,
        entrenamiento.id,
        ejercicioId,
        entrenamiento.id
      );
      await db.runAsync(
        'INSERT INTO serie (id, entrenamiento_ejercicio_id, numero) VALUES (?, ?, 1)',
        randomUUID(),
        id
      );
    });
    return resultado;
  });
}

export function anadirSerie(usuarioId: string, entrenamientoEjercicioId: string): Promise<void> {
  return enCola(async (db) => {
    const { changes } = await db.runAsync(
      `INSERT INTO serie (id, entrenamiento_ejercicio_id, numero)
       SELECT ?, ee.id,
         (SELECT COALESCE(MAX(numero), 0) + 1 FROM serie WHERE entrenamiento_ejercicio_id = ee.id)
       FROM entrenamiento_ejercicio ee
       WHERE ee.id = ? AND ee.id IN (${EJERCICIOS_EN_CURSO})`,
      randomUUID(),
      entrenamientoEjercicioId,
      usuarioId
    );
    if (changes === 0) {
      throw new Error('El ejercicio no está en el entrenamiento en curso.');
    }
  });
}

// Repeticiones: entero de 0 a 999. Peso: de 0 a 9999 con dos decimales como mucho.
function enRango(cambio: CambioSerie): boolean {
  if ('repeticiones' in cambio) {
    const r = cambio.repeticiones;
    return r === null || (Number.isInteger(r) && r >= 0 && r <= 999);
  }
  const p = cambio.peso;
  // Redondear y comparar: multiplicar por 100 y mirar si es entero falla con 72.35.
  return p === null || (p >= 0 && p <= 9999 && Math.round(p * 100) / 100 === p);
}

export function guardarSerie(
  usuarioId: string,
  serieId: string,
  cambio: CambioSerie
): Promise<void> {
  const [columna, valor] =
    'repeticiones' in cambio
      ? (['repeticiones', cambio.repeticiones] as const)
      : (['peso', cambio.peso] as const);
  const valido = enRango(cambio);
  return enCola(async (db) => {
    if (!valido) {
      throw new Error('Valor fuera de rango.');
    }
    const { changes } = await db.runAsync(
      `UPDATE serie SET ${columna} = ?
       WHERE id = ? AND entrenamiento_ejercicio_id IN (${EJERCICIOS_EN_CURSO})`,
      valor,
      serieId,
      usuarioId
    );
    if (changes === 0) {
      throw new Error('La serie no está en el entrenamiento en curso.');
    }
  });
}

// Las siguientes bajan un número, para que no queden huecos.
export function borrarSerie(usuarioId: string, serieId: string): Promise<void> {
  return enCola((db) =>
    db.withTransactionAsync(async () => {
      const serie = await db.getFirstAsync<{ ejercicioId: string; numero: number }>(
        `SELECT entrenamiento_ejercicio_id AS ejercicioId, numero FROM serie
         WHERE id = ? AND entrenamiento_ejercicio_id IN (${EJERCICIOS_EN_CURSO})`,
        serieId,
        usuarioId
      );
      if (!serie) {
        return;
      }
      await db.runAsync('DELETE FROM serie WHERE id = ?', serieId);
      await db.runAsync(
        'UPDATE serie SET numero = numero - 1 WHERE entrenamiento_ejercicio_id = ? AND numero > ?',
        serie.ejercicioId,
        serie.numero
      );
    })
  );
}

// Sus series se borran en cascada; el ejercicio sigue registrado.
export function quitarEjercicio(
  usuarioId: string,
  entrenamientoEjercicioId: string
): Promise<void> {
  return enCola(async (db) => {
    await db.runAsync(
      `DELETE FROM entrenamiento_ejercicio WHERE id = ? AND id IN (${EJERCICIOS_EN_CURSO})`,
      entrenamientoEjercicioId,
      usuarioId
    );
  });
}
