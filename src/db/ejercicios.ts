import { enCola, marcarCambio } from './conexion';
import { limpiarNombre, normalizarNombre } from './normalizar';

export type Ejercicio = { id: string; nombre: string };
// enUso: está en algún entrenamiento, guardado o en curso.
export type FichaEjercicio = Ejercicio & { enUso: boolean };
export type ResultadoNombreEjercicio = { ok: true } | { ok: false; error: 'vacio' | 'repetido' };

export function listarEjercicios(usuarioId: string): Promise<Ejercicio[]> {
  return enCola((db) =>
    db.getAllAsync<Ejercicio>(
      'SELECT id, nombre FROM ejercicio WHERE usuario_id = ? ORDER BY nombre_normalizado',
      usuarioId
    )
  );
}

export function obtenerEjercicio(usuarioId: string, id: string): Promise<FichaEjercicio | null> {
  return enCola(async (db) => {
    const fila = await db.getFirstAsync<Ejercicio & { enUso: number }>(
      `SELECT id, nombre,
         EXISTS (SELECT 1 FROM entrenamiento_ejercicio WHERE ejercicio_id = ejercicio.id) AS enUso
       FROM ejercicio WHERE id = ? AND usuario_id = ?`,
      id,
      usuarioId
    );
    return fila && { ...fila, enUso: fila.enUso === 1 };
  });
}

// Solo si no está en ningún entrenamiento: así no se pierden marcas.
export function borrarEjercicio(usuarioId: string, id: string): Promise<void> {
  return enCola((db) =>
    db.withTransactionAsync(async () => {
      const { changes } = await db.runAsync(
        `DELETE FROM ejercicio WHERE id = ? AND usuario_id = ?
         AND NOT EXISTS (SELECT 1 FROM entrenamiento_ejercicio WHERE ejercicio_id = ejercicio.id)`,
        id,
        usuarioId
      );
      if (changes === 0) {
        throw new Error('El ejercicio no existe o está en algún entrenamiento.');
      }
      await marcarCambio(db, usuarioId);
    })
  );
}

// El UNIQUE (usuario_id, nombre_normalizado) decide si está repetido.
export function cambiarNombreEjercicio(
  usuarioId: string,
  id: string,
  nombre: string
): Promise<ResultadoNombreEjercicio> {
  const limpio = limpiarNombre(nombre);
  return enCola(async (db) => {
    if (!limpio) {
      return { ok: false, error: 'vacio' };
    }
    try {
      await db.withTransactionAsync(async () => {
        const { changes } = await db.runAsync(
          'UPDATE ejercicio SET nombre = ?, nombre_normalizado = ? WHERE id = ? AND usuario_id = ?',
          limpio,
          normalizarNombre(limpio),
          id,
          usuarioId
        );
        if (changes === 0) {
          throw new Error('El ejercicio no existe.');
        }
        await marcarCambio(db, usuarioId);
      });
    } catch (error) {
      if (String(error).includes('UNIQUE constraint failed: ejercicio.usuario_id')) {
        return { ok: false, error: 'repetido' };
      }
      throw error;
    }
    return { ok: true };
  });
}
