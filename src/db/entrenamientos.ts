import { randomUUID } from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import { enCola, marcarCambio, quitarDescanso } from './conexion';
import { limpiarNombre, normalizarNombre } from './normalizar';
import type { Ejercicio } from './ejercicios';
import type { Usuario } from './usuarios';
import { enRango } from './validar';

export type Serie = {
  id: string;
  numero: number;
  repeticiones: number | null;
  peso: number | null;
};
// id: el de entrenamiento_ejercicio; registradoId: el del ejercicio registrado.
export type EjercicioEnCurso = { id: string; registradoId: string; nombre: string; series: Serie[] };
// inicio: hora local 'YYYY-MM-DDTHH:mm:ss', sin zona.
export type EntrenamientoEnCurso = { id: string; inicio: string; ejercicios: EjercicioEnCurso[] };
export type ResumenGuardado = { id: string; inicio: string; ejercicios: string[]; series: number };
export type EntrenamientoGuardado = {
  id: string;
  inicio: string;
  descansoSegundos: number;
  ejercicios: EjercicioEnCurso[];
};
// id: el del entrenamiento guardado.
export type Marca = { id: string; inicio: string; series: Serie[] };
// Lo que va en el archivo exportado. El orden de los ejercicios es su posición en la lista.
export type Exportacion = {
  app: 'simpleGym';
  version: 1;
  usuario: Usuario & { descansoSegundos: number; ultimoCambio: string };
  ejercicios: Ejercicio[];
  entrenamientos: {
    id: string;
    inicio: string;
    descansoSegundos: number;
    ejercicios: { id: string; ejercicioId: string; series: Serie[] }[];
  }[];
};
export type CambioSerie = { repeticiones: number | null } | { peso: number | null };
export type ResultadoEjercicio = { ok: true } | { ok: false; error: 'vacio' | 'yaEsta' };

// Filas de entrenamiento_ejercicio que el usuario (parámetro) puede modificar.
const EJERCICIOS_EN_CURSO = `SELECT ee.id FROM entrenamiento_ejercicio ee
  JOIN entrenamiento e ON e.id = ee.entrenamiento_id
  WHERE e.usuario_id = ? AND e.estado = 'en_curso'`;

type Fila = {
  entrenamientoId: string;
  inicio: string;
  descansoSegundos: number | null;
  ejercicioId: string | null;
  registradoId: string;
  nombre: string;
  serieId: string | null;
  numero: number;
  repeticiones: number | null;
  peso: number | null;
};

// condicion: texto fijo de src/db sobre `e`; los valores van en parámetros. Interna de src/db.
export async function leerEntrenamientos(
  db: SQLiteDatabase,
  condicion: string,
  ...parametros: string[]
) {
  const filas = await db.getAllAsync<Fila>(
    `SELECT e.id AS entrenamientoId, e.inicio, e.descanso_segundos AS descansoSegundos,
            ee.id AS ejercicioId, ee.ejercicio_id AS registradoId, ej.nombre,
            s.id AS serieId, s.numero, s.repeticiones, s.peso
     FROM entrenamiento e
     LEFT JOIN entrenamiento_ejercicio ee ON ee.entrenamiento_id = e.id
     LEFT JOIN ejercicio ej ON ej.id = ee.ejercicio_id
     LEFT JOIN serie s ON s.entrenamiento_ejercicio_id = ee.id
     WHERE ${condicion}
     ORDER BY e.inicio DESC, e.id DESC, ee.orden, ee.id, s.numero`,
    ...parametros
  );
  const entrenamientos: (EntrenamientoEnCurso & { descansoSegundos: number | null })[] = [];
  for (const fila of filas) {
    let entrenamiento = entrenamientos.at(-1);
    if (entrenamiento?.id !== fila.entrenamientoId) {
      const { entrenamientoId: id, inicio, descansoSegundos } = fila;
      entrenamiento = { id, inicio, descansoSegundos, ejercicios: [] };
      entrenamientos.push(entrenamiento);
    }
    const { ejercicioId, registradoId, nombre, serieId, numero, repeticiones, peso } = fila;
    if (ejercicioId === null) {
      continue;
    }
    let ejercicio = entrenamiento.ejercicios.at(-1);
    if (ejercicio?.id !== ejercicioId) {
      ejercicio = { id: ejercicioId, registradoId, nombre, series: [] };
      entrenamiento.ejercicios.push(ejercicio);
    }
    if (serieId !== null) {
      ejercicio.series.push({ id: serieId, numero, repeticiones, peso });
    }
  }
  return entrenamientos;
}

export function obtenerEntrenamientoEnCurso(
  usuarioId: string
): Promise<EntrenamientoEnCurso | null> {
  return enCola(async (db) => {
    const [actual] = await leerEntrenamientos(
      db,
      "e.usuario_id = ? AND e.estado = 'en_curso'",
      usuarioId
    );
    return actual
      ? { id: actual.id, inicio: actual.inicio, ejercicios: actual.ejercicios }
      : null;
  });
}

// Con todas sus series, del más reciente al más antiguo.
export function listarGuardadosCompletos(usuarioId: string): Promise<EntrenamientoGuardado[]> {
  return enCola(async (db) => {
    const guardados = await leerEntrenamientos(
      db,
      "e.usuario_id = ? AND e.estado = 'guardado'",
      usuarioId
    );
    // Todo guardado tiene su descanso.
    return guardados as EntrenamientoGuardado[];
  });
}

export function listarGuardados(usuarioId: string): Promise<ResumenGuardado[]> {
  return enCola(async (db) => {
    const guardados = await leerEntrenamientos(
      db,
      "e.usuario_id = ? AND e.estado = 'guardado'",
      usuarioId
    );
    return guardados.map(({ id, inicio, ejercicios }) => ({
      id,
      inicio,
      ejercicios: ejercicios.map((ejercicio) => ejercicio.nombre),
      series: ejercicios.reduce((total, ejercicio) => total + ejercicio.series.length, 0),
    }));
  });
}

export function obtenerGuardado(
  usuarioId: string,
  id: string
): Promise<EntrenamientoGuardado | null> {
  return enCola(async (db) => {
    const [guardado] = await leerEntrenamientos(
      db,
      "e.id = ? AND e.usuario_id = ? AND e.estado = 'guardado'",
      id,
      usuarioId
    );
    // Todo guardado tiene su descanso.
    return (guardado as EntrenamientoGuardado | undefined) ?? null;
  });
}

// Solo los datos guardados de este usuario. Los campos se eligen uno a uno: nada más llega al archivo.
export function leerExportacion(usuarioId: string): Promise<Exportacion> {
  return enCola(async (db) => {
    const usuario = await db.getFirstAsync<Exportacion['usuario']>(
      `SELECT id, nombre, color, avatar, descanso_segundos AS descansoSegundos,
              ultimo_cambio AS ultimoCambio
       FROM usuario WHERE id = ?`,
      usuarioId
    );
    if (!usuario) {
      throw new Error('El usuario no existe.');
    }
    const ejercicios = await db.getAllAsync<Ejercicio>(
      'SELECT id, nombre FROM ejercicio WHERE usuario_id = ? ORDER BY nombre_normalizado',
      usuarioId
    );
    const guardados = await leerEntrenamientos(
      db,
      "e.usuario_id = ? AND e.estado = 'guardado'",
      usuarioId
    );
    return {
      app: 'simpleGym',
      version: 1,
      usuario,
      ejercicios,
      entrenamientos: guardados.map((entrenamiento) => ({
        id: entrenamiento.id,
        inicio: entrenamiento.inicio,
        // Todo guardado tiene su descanso.
        descansoSegundos: entrenamiento.descansoSegundos!,
        ejercicios: entrenamiento.ejercicios.map(({ id, registradoId, series }) => ({
          id,
          ejercicioId: registradoId,
          series,
        })),
      })),
    };
  });
}

export function obtenerUltimoGuardado(usuarioId: string): Promise<string | null> {
  return enCola(async (db) => {
    const fila = await db.getFirstAsync<{ inicio: string }>(
      `SELECT inicio FROM entrenamiento WHERE usuario_id = ? AND estado = 'guardado'
       ORDER BY inicio DESC, id DESC LIMIT 1`,
      usuarioId
    );
    return fila?.inicio ?? null;
  });
}

// Una fila por serie; clave agrupa las de una misma marca.
type FilaMarca = Serie & { clave: string; entrenamientoId: string; inicio: string };

function agruparMarcas(filas: FilaMarca[]): Map<string, Marca> {
  const marcas = new Map<string, Marca>();
  for (const { clave, entrenamientoId, inicio, ...serie } of filas) {
    let marca = marcas.get(clave);
    if (!marca) {
      marca = { id: entrenamientoId, inicio, series: [] };
      marcas.set(clave, marca);
    }
    marca.series.push(serie);
  }
  return marcas;
}

export function obtenerUltimasVeces(usuarioId: string): Promise<Record<string, Marca>> {
  return enCola(async (db) => {
    const filas = await db.getAllAsync<FilaMarca>(
      `SELECT actual.id AS clave, e.id AS entrenamientoId, e.inicio,
              s.id, s.numero, s.repeticiones, s.peso
       FROM entrenamiento c
       JOIN entrenamiento_ejercicio actual ON actual.entrenamiento_id = c.id
       JOIN entrenamiento e ON e.id = (
         SELECT g.id FROM entrenamiento g
         JOIN entrenamiento_ejercicio ge ON ge.entrenamiento_id = g.id
         WHERE g.usuario_id = c.usuario_id AND g.estado = 'guardado'
           AND ge.ejercicio_id = actual.ejercicio_id
         ORDER BY g.inicio DESC, g.id DESC LIMIT 1
       )
       JOIN entrenamiento_ejercicio ee
         ON ee.entrenamiento_id = e.id AND ee.ejercicio_id = actual.ejercicio_id
       JOIN serie s ON s.entrenamiento_ejercicio_id = ee.id
       WHERE c.usuario_id = ? AND c.estado = 'en_curso'
       ORDER BY s.numero`,
      usuarioId
    );
    return Object.fromEntries(agruparMarcas(filas));
  });
}

export function listarMarcas(usuarioId: string, ejercicioId: string): Promise<Marca[]> {
  return enCola(async (db) => {
    const filas = await db.getAllAsync<FilaMarca>(
      `SELECT e.id AS clave, e.id AS entrenamientoId, e.inicio,
              s.id, s.numero, s.repeticiones, s.peso
       FROM entrenamiento e
       JOIN entrenamiento_ejercicio ee ON ee.entrenamiento_id = e.id
       JOIN serie s ON s.entrenamiento_ejercicio_id = ee.id
       WHERE e.usuario_id = ? AND e.estado = 'guardado' AND ee.ejercicio_id = ?
       ORDER BY e.inicio DESC, e.id DESC, s.numero`,
      usuarioId,
      ejercicioId
    );
    return [...agruparMarcas(filas).values()];
  });
}

// Descarta lo vacío y deja de poder modificarse. Si no queda nada, no cambia nada.
export function guardarEntrenamiento(usuarioId: string, id: string): Promise<void> {
  return enCola((db) =>
    db.withTransactionAsync(async () => {
      const enCurso = await db.getFirstAsync(
        "SELECT 1 FROM entrenamiento WHERE id = ? AND usuario_id = ? AND estado = 'en_curso'",
        id,
        usuarioId
      );
      if (!enCurso) {
        throw new Error('El entrenamiento no está en curso.');
      }
      const susEjercicios = 'SELECT id FROM entrenamiento_ejercicio WHERE entrenamiento_id = ?';
      await db.runAsync(
        `DELETE FROM serie WHERE repeticiones IS NULL AND peso IS NULL
         AND entrenamiento_ejercicio_id IN (${susEjercicios})`,
        id
      );
      await db.runAsync(
        `DELETE FROM entrenamiento_ejercicio WHERE entrenamiento_id = ?
         AND NOT EXISTS (SELECT 1 FROM serie WHERE entrenamiento_ejercicio_id = entrenamiento_ejercicio.id)`,
        id
      );
      if (!(await db.getFirstAsync(susEjercicios, id))) {
        throw new Error('El entrenamiento no tiene datos que guardar.');
      }
      // ROW_NUMBER calcula todos los números antes de cambiar ninguna fila.
      await db.runAsync(
        `UPDATE serie SET numero = n.numero FROM (
           SELECT id, ROW_NUMBER() OVER (
             PARTITION BY entrenamiento_ejercicio_id ORDER BY numero, id) AS numero
           FROM serie WHERE entrenamiento_ejercicio_id IN (${susEjercicios})
         ) AS n WHERE serie.id = n.id`,
        id
      );
      await db.runAsync(
        `UPDATE entrenamiento_ejercicio SET orden = n.orden FROM (
           SELECT id, ROW_NUMBER() OVER (ORDER BY orden, id) AS orden
           FROM entrenamiento_ejercicio WHERE entrenamiento_id = ?
         ) AS n WHERE entrenamiento_ejercicio.id = n.id`,
        id
      );
      await db.runAsync(
        `UPDATE entrenamiento SET estado = 'guardado',
           descanso_segundos = (SELECT descanso_segundos FROM usuario WHERE id = usuario_id)
         WHERE id = ?`,
        id
      );
      await quitarDescanso(db, usuarioId);
      await marcarCambio(db, usuarioId);
    })
  );
}

export function listarUsuariosEnCurso(): Promise<Usuario[]> {
  return enCola((db) =>
    db.getAllAsync<Usuario>(
      `SELECT u.id, u.nombre, u.color, u.avatar FROM usuario u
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
  return enCola((db) =>
    db.withTransactionAsync(async () => {
      await db.runAsync(
        "DELETE FROM entrenamiento WHERE id = ? AND usuario_id = ? AND estado = 'en_curso'",
        id,
        usuarioId
      );
      await quitarDescanso(db, usuarioId);
    })
  );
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
