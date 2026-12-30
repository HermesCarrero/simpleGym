import { NativeModule, PermissionStatus, requireNativeModule } from 'expo';
import * as Notifications from 'expo-notifications';
import { useMemo, useSyncExternalStore } from 'react';

import { cancelarDescansoQueTermina, obtenerDescanso } from '../db';

// modules/alarma: la cuenta atrás en las notificaciones y la alarma, que suena también en silencio.
// Con la app en pantalla no hay notificaciones: lo muestra la propia app.
declare class ModuloAlarma extends NativeModule<{ onCambio: () => void; onCancelada: () => void }> {
  programar(id: string, fin: number, nombre: string, ejercicio: string): Promise<void>;
  cancelar(id: string): Promise<void>;
  canceladas(): Promise<Record<string, number>>;
  olvidarCancelada(id: string, fin: number): Promise<void>;
  sonando(): string;
  parar(id: string): void;
}

const Alarma = requireNativeModule<ModuloAlarma>('Alarma');

export type AlarmaSonando = { id: string; nombre: string; ejercicio: string };

function escucharAlarmas(alCambiar: () => void) {
  const escucha = Alarma.addListener('onCambio', alCambiar);
  return () => escucha.remove();
}

/** Los descansos terminados cuya alarma suena ahora; `id` es el del usuario. */
export function useAlarmasSonando(): AlarmaSonando[] {
  const lista = useSyncExternalStore(escucharAlarmas, () => Alarma.sonando());
  return useMemo(() => JSON.parse(lista), [lista]);
}

export function pararAlarma(usuarioId: string) {
  Alarma.parar(usuarioId);
}

/** Al cancelar un descanso desde su notificación. Devuelve cómo dejar de escuchar. */
export function escucharCanceladas(alCancelar: () => void) {
  const escucha = Alarma.addListener('onCancelada', alCancelar);
  return () => escucha.remove();
}

/** Apunta en la base de datos lo cancelado desde las notificaciones, quizá con la app cerrada. */
export async function aplicarCanceladas(): Promise<void> {
  for (const [usuarioId, fin] of Object.entries(await Alarma.canceladas())) {
    await cancelarDescansoQueTermina(usuarioId, fin);
    await Alarma.olvidarCancelada(usuarioId, fin);
  }
}

// De cuando la alarma sonaba desde la notificación.
const CANALES_ANTERIORES = ['alarma', 'alarma-2'];

let cola: Promise<unknown> = Promise.resolve();

// Deja la alarma como dice la base de datos. true si hay un descanso activo.
async function actualizarAviso(usuarioId: string): Promise<boolean> {
  await aplicarCanceladas();
  const usuario = await obtenerDescanso(usuarioId);
  // Cancelado o usuario borrado: quita la programada y la que esté sonando.
  if (!usuario?.descanso) {
    await Alarma.cancelar(usuarioId);
    return false;
  }
  const { fin, ejercicio } = usuario.descanso;
  // Terminado solo: la alarma sigue sonando hasta que se pare.
  if (fin <= Date.now()) return false;
  await Promise.all(CANALES_ANTERIORES.map(Notifications.deleteNotificationChannelAsync));
  // Una alarma por usuario: sustituye a la anterior y, si aún sonaba, la calla.
  await Alarma.programar(usuarioId, fin, usuario.nombre, ejercicio);
  return true;
}

// De una en una: una lectura antigua no puede programar después de una cancelación.
function encolar(usuarioId: string): Promise<boolean> {
  const turno = cola.then(() => actualizarAviso(usuarioId));
  cola = turno.catch(() => {});
  return turno;
}

export async function hayPermisoDeAviso(): Promise<boolean> {
  const { status } = await Notifications.getPermissionsAsync();
  return status === PermissionStatus.GRANTED;
}

// Llamar después de cada cambio en el descanso de un usuario, también al renombrarlo o borrarlo.
// false: hay un descanso activo, pero no hay permiso para avisar.
export async function sincronizarAviso(usuarioId: string): Promise<boolean> {
  if (!(await encolar(usuarioId)) || (await hayPermisoDeAviso())) {
    return true;
  }
  // Fuera de la cola: el diálogo del sistema no retiene a los demás usuarios.
  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== PermissionStatus.GRANTED) return false;
  // Recién concedido: falta mostrar la cuenta atrás.
  await encolar(usuarioId);
  return true;
}
