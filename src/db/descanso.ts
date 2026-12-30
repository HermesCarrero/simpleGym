import { enCola, marcarCambio, quitarDescanso } from './conexion';

// inicio y fin: ms desde 1970.
export type Descanso = { inicio: number; fin: number; ejercicio: string };

export function obtenerDuracionDescanso(usuarioId: string): Promise<number> {
  return enCola(async (db) => {
    const fila = await db.getFirstAsync<{ segundos: number }>(
      'SELECT descanso_segundos AS segundos FROM usuario WHERE id = ?',
      usuarioId
    );
    if (!fila) {
      throw new Error('El usuario no existe.');
    }
    return fila.segundos;
  });
}

// De 1 segundo a 99:59.
export function guardarDuracionDescanso(usuarioId: string, segundos: number): Promise<void> {
  return enCola(async (db) => {
    if (!Number.isInteger(segundos) || segundos < 1 || segundos > 5999) {
      throw new Error('Duración fuera de rango.');
    }
    await db.withTransactionAsync(async () => {
      const { changes } = await db.runAsync(
        'UPDATE usuario SET descanso_segundos = ? WHERE id = ?',
        segundos,
        usuarioId
      );
      if (changes === 0) {
        throw new Error('El usuario no existe.');
      }
      await marcarCambio(db, usuarioId);
    });
  });
}

// Los que aún no han terminado, por ID de usuario.
export function listarDescansos(): Promise<Record<string, Descanso>> {
  return enCola(async (db) => {
    const filas = await db.getAllAsync<Descanso & { usuarioId: string }>(
      `SELECT id AS usuarioId, descanso_inicio AS inicio, descanso_fin AS fin,
              descanso_ejercicio AS ejercicio
       FROM usuario WHERE descanso_fin > ?`,
      Date.now()
    );
    return Object.fromEntries(filas.map(({ usuarioId, ...descanso }) => [usuarioId, descanso]));
  });
}

// null: el usuario no existe. El descanso puede haber terminado ya.
export function obtenerDescanso(
  usuarioId: string
): Promise<{ nombre: string; descanso: Descanso | null } | null> {
  return enCola(async (db) => {
    const fila = await db.getFirstAsync<{
      nombre: string;
      inicio: number;
      fin: number | null;
      ejercicio: string;
    }>(
      `SELECT nombre, descanso_inicio AS inicio, descanso_fin AS fin,
              descanso_ejercicio AS ejercicio
       FROM usuario WHERE id = ?`,
      usuarioId
    );
    if (!fila) {
      return null;
    }
    const { nombre, inicio, fin, ejercicio } = fila;
    return { nombre, descanso: fin === null ? null : { inicio, fin, ejercicio } };
  });
}

// Si ya había uno, se reinicia.
export function iniciarDescanso(usuarioId: string, ejercicio: string): Promise<void> {
  return enCola(async (db) => {
    const ahora = Date.now();
    const { changes } = await db.runAsync(
      `UPDATE usuario SET descanso_inicio = ?, descanso_fin = ? + descanso_segundos * 1000,
         descanso_ejercicio = ?
       WHERE id = ?`,
      ahora,
      ahora,
      ejercicio,
      usuarioId
    );
    if (changes === 0) {
      throw new Error('El usuario no existe.');
    }
  });
}

// Solo si es ese: puede haberse iniciado otro después.
export function cancelarDescansoQueTermina(usuarioId: string, fin: number): Promise<void> {
  return enCola(async (db) => {
    const fila = await db.getFirstAsync(
      'SELECT id FROM usuario WHERE id = ? AND descanso_fin = ?',
      usuarioId,
      fin
    );
    if (fila) await quitarDescanso(db, usuarioId);
  });
}

export function cancelarDescanso(usuarioId: string): Promise<void> {
  return enCola((db) => quitarDescanso(db, usuarioId));
}
