import { enCola, marcarCambio } from './conexion';
import { limpiarNombre, normalizarNombre } from './normalizar';

export type Ejercicio = { id: string; nombre: string };
export type ResultadoNombreEjercicio = { ok: true } | { ok: false; error: 'vacio' | 'repetido' };

export function listarEjercicios(usuarioId: string): Promise<Ejercicio[]> {
  return enCola((db) =>
    db.getAllAsync<Ejercicio>(
      'SELECT id, nombre FROM ejercicio WHERE usuario_id = ? ORDER BY nombre_normalizado',
      usuarioId
    )
  );
}

export function obtenerEjercicio(usuarioId: string, id: string): Promise<Ejercicio | null> {
  return enCola((db) =>
    db.getFirstAsync<Ejercicio>(
      'SELECT id, nombre FROM ejercicio WHERE id = ? AND usuario_id = ?',
      id,
      usuarioId
    )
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
