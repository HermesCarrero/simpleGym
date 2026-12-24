import { randomUUID } from 'expo-crypto';
import type { SQLiteBindValue, SQLiteDatabase } from 'expo-sqlite';

import { enCola } from './conexion';
import { leerEntrenamientos, type Exportacion, type Serie } from './entrenamientos';
import { limpiarNombre, normalizarNombre } from './normalizar';
import type { Usuario } from './usuarios';

export type ResumenImportacion = {
  // El usuario del móvil que se sustituiría; null si el del archivo es nuevo.
  actual: Usuario | null;
  // Su último cambio. Se pasa a importarDatos, que no escribe si ya es otro.
  visto: string | null;
  masAntiguo: boolean;
  // Inicio de cada guardado que se perdería, del más antiguo al más reciente.
  entrenamientosPerdidos: string[];
  ejerciciosPerdidos: string[];
  conservaEnCurso: boolean;
  nombreOcupado: boolean;
};
export type ResultadoImportacion =
  | { ok: true; usuario: Usuario }
  | { ok: false; error: 'vacio' | 'repetido' | 'cambiado' | 'noValido' };

function leerActual(db: SQLiteDatabase, id: string) {
  return db.getFirstAsync<Usuario & { ultimoCambio: string }>(
    'SELECT id, nombre, color, avatar, ultimo_cambio AS ultimoCambio FROM usuario WHERE id = ?',
    id
  );
}

// El nombre lo tiene otro usuario.
async function ocupado(db: SQLiteDatabase, id: string, nombre: string): Promise<boolean> {
  const otro = await db.getFirstAsync(
    'SELECT 1 FROM usuario WHERE nombre_normalizado = ? AND id <> ?',
    normalizarNombre(nombre),
    id
  );
  return otro !== null;
}

// Lo que hay que avisar antes de importar. No escribe nada.
export function prepararImportacion(datos: Exportacion): Promise<ResumenImportacion> {
  return enCola(async (db) => {
    const { id, nombre, ultimoCambio } = datos.usuario;
    const actual = await leerActual(db, id);
    const guardados = await db.getAllAsync<{ id: string; inicio: string }>(
      `SELECT id, inicio FROM entrenamiento WHERE usuario_id = ? AND estado = 'guardado'
       ORDER BY inicio, id`,
      id
    );
    const ejercicios = await db.getAllAsync<{ id: string; nombre: string; enCurso: number }>(
      `SELECT id, nombre, EXISTS (
         SELECT 1 FROM entrenamiento_ejercicio ee
         JOIN entrenamiento e ON e.id = ee.entrenamiento_id
         WHERE ee.ejercicio_id = ejercicio.id AND e.estado = 'en_curso') AS enCurso
       FROM ejercicio WHERE usuario_id = ? ORDER BY nombre_normalizado`,
      id
    );
    const enCurso = await db.getFirstAsync(
      "SELECT 1 FROM entrenamiento WHERE usuario_id = ? AND estado = 'en_curso'",
      id
    );
    const enArchivo = new Set(datos.entrenamientos.map((entrenamiento) => entrenamiento.id));
    const idsArchivo = new Set(datos.ejercicios.map((ejercicio) => ejercicio.id));
    const nombresArchivo = new Set(
      datos.ejercicios.map((ejercicio) => normalizarNombre(ejercicio.nombre))
    );
    return {
      actual: actual && {
        id: actual.id,
        nombre: actual.nombre,
        color: actual.color,
        avatar: actual.avatar,
      },
      visto: actual?.ultimoCambio ?? null,
      masAntiguo: actual !== null && ultimoCambio < actual.ultimoCambio,
      entrenamientosPerdidos: guardados
        .filter((guardado) => !enArchivo.has(guardado.id))
        .map((guardado) => guardado.inicio),
      ejerciciosPerdidos: ejercicios
        .filter(
          (ejercicio) =>
            !ejercicio.enCurso &&
            !idsArchivo.has(ejercicio.id) &&
            !nombresArchivo.has(normalizarNombre(ejercicio.nombre))
        )
        .map((ejercicio) => ejercicio.nombre),
      conservaEnCurso: enCurso !== null,
      nombreOcupado: await ocupado(db, id, nombre),
    };
  });
}

type Entrenamiento = {
  id: string;
  inicio: string;
  descansoSegundos: number | null;
  estado: 'en_curso' | 'guardado';
  ejercicios: { id: string; ejercicioId: string; series: Serie[] }[];
};

// Sentencias preparadas una vez: puede haber miles de series.
async function insertarEntrenamientos(
  db: SQLiteDatabase,
  usuarioId: string,
  entrenamientos: Entrenamiento[]
) {
  const sentencias = await Promise.all(
    [
      `INSERT INTO entrenamiento (id, usuario_id, inicio, descanso_segundos, estado)
       VALUES (?, ?, ?, ?, ?)`,
      `INSERT INTO entrenamiento_ejercicio (id, entrenamiento_id, ejercicio_id, orden)
       VALUES (?, ?, ?, ?)`,
      `INSERT INTO serie (id, entrenamiento_ejercicio_id, numero, repeticiones, peso)
       VALUES (?, ?, ?, ?, ?)`,
    ].map((consulta) => db.prepareAsync(consulta))
  );
  const [entrenamiento, ejercicio, serie] = sentencias.map(
    (sentencia) =>
      (...valores: SQLiteBindValue[]) =>
        sentencia.executeAsync(valores)
  );
  try {
    for (const { id, inicio, descansoSegundos, estado, ejercicios } of entrenamientos) {
      await entrenamiento(id, usuarioId, inicio, descansoSegundos, estado);
      for (const [posicion, hecho] of ejercicios.entries()) {
        await ejercicio(hecho.id, id, hecho.ejercicioId, posicion + 1);
        for (const { id: serieId, numero, repeticiones, peso } of hecho.series) {
          await serie(serieId, hecho.id, numero, repeticiones, peso);
        }
      }
    }
  } finally {
    for (const sentencia of sentencias) {
      await sentencia.finalizeAsync();
    }
  }
}

// datos: los que devuelve validarExportacion. Sustituye al usuario entero o lo crea, sin mezclar:
// solo se conserva su entrenamiento en curso, con los ejercicios que use.
export function importarDatos(
  datos: Exportacion,
  nombre: string,
  visto: string | null
): Promise<ResultadoImportacion> {
  const limpio = limpiarNombre(nombre);
  const { id, color, avatar, descansoSegundos, ultimoCambio } = datos.usuario;
  return enCola(async (db) => {
    if (!limpio) {
      return { ok: false, error: 'vacio' };
    }
    let resultado: ResultadoImportacion = {
      ok: true,
      usuario: { id, nombre: limpio, color, avatar },
    };
    try {
      await db.withTransactionAsync(async () => {
        const actual = await leerActual(db, id);
        if ((actual?.ultimoCambio ?? null) !== visto) {
          resultado = { ok: false, error: 'cambiado' };
          return;
        }
        if (await ocupado(db, id, limpio)) {
          resultado = { ok: false, error: 'repetido' };
          return;
        }

        const [enCurso] = await leerEntrenamientos(
          db,
          "e.usuario_id = ? AND e.estado = 'en_curso'",
          id
        );
        // Cada ejercicio en curso pasa al del archivo con su ID o su nombre; si no hay, se conserva.
        const idsArchivo = new Set(datos.ejercicios.map((ejercicio) => ejercicio.id));
        const porNombre = new Map(
          datos.ejercicios.map((ejercicio) => [normalizarNombre(ejercicio.nombre), ejercicio.id])
        );
        const conservados: Exportacion['ejercicios'] = [];
        const series = new Map<string, Serie[]>();
        for (const hecho of enCurso?.ejercicios ?? []) {
          let destino = idsArchivo.has(hecho.registradoId)
            ? hecho.registradoId
            : porNombre.get(normalizarNombre(hecho.nombre));
          if (destino === undefined) {
            destino = hecho.registradoId;
            conservados.push({ id: destino, nombre: hecho.nombre });
          }
          series.set(destino, [...(series.get(destino) ?? []), ...hecho.series]);
        }

        // Si lo que queda no es lo del archivo, los datos han cambiado ahora.
        // Tampoco vale una fecha futura: haría pasar por antiguos los archivos siguientes.
        const ahora = new Date().toISOString();
        const cambio =
          limpio !== datos.usuario.nombre || conservados.length > 0 || ultimoCambio > ahora
            ? ahora
            : ultimoCambio;
        // La fila no se borra: lleva el descanso en marcha.
        const normalizado = normalizarNombre(limpio);
        const valores = [limpio, normalizado, color, avatar, descansoSegundos, cambio, id];
        await db.runAsync(
          actual
            ? `UPDATE usuario SET nombre = ?, nombre_normalizado = ?, color = ?, avatar = ?,
                 descanso_segundos = ?, ultimo_cambio = ?
               WHERE id = ?`
            : `INSERT INTO usuario
                 (nombre, nombre_normalizado, color, avatar, descanso_segundos, ultimo_cambio, id)
               VALUES (?, ?, ?, ?, ?, ?, ?)`,
          valores
        );
        await db.runAsync('DELETE FROM entrenamiento WHERE usuario_id = ?', id);
        await db.runAsync('DELETE FROM ejercicio WHERE usuario_id = ?', id);
        for (const ejercicio of [...datos.ejercicios, ...conservados]) {
          await db.runAsync(
            'INSERT INTO ejercicio (id, usuario_id, nombre, nombre_normalizado) VALUES (?, ?, ?, ?)',
            ejercicio.id,
            id,
            ejercicio.nombre,
            normalizarNombre(ejercicio.nombre)
          );
        }

        const entrenamientos: Entrenamiento[] = datos.entrenamientos.map((entrenamiento) => ({
          ...entrenamiento,
          estado: 'guardado',
        }));
        if (enCurso) {
          // Con ID nuevas: el archivo puede traerlo ya guardado.
          entrenamientos.push({
            id: randomUUID(),
            inicio: enCurso.inicio,
            descansoSegundos: null,
            estado: 'en_curso',
            ejercicios: [...series].map(([ejercicioId, suyas]) => ({
              id: randomUUID(),
              ejercicioId,
              series: suyas.map((serie, posicion) => ({
                ...serie,
                id: randomUUID(),
                numero: posicion + 1,
              })),
            })),
          });
        }
        await insertarEntrenamientos(db, id, entrenamientos);
      });
    } catch (error) {
      // Lo del usuario ya está borrado: una ID que choca es de otro.
      if (/UNIQUE constraint failed: \w+\.id\b/.test(String(error))) {
        return { ok: false, error: 'noValido' };
      }
      throw error;
    }
    return resultado;
  });
}
