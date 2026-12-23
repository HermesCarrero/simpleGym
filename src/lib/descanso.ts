import { PermissionStatus } from 'expo';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';

import { obtenerDescanso } from '../db';

const CANAL = 'descanso';

let cola: Promise<unknown> = Promise.resolve();

// Deja el aviso como dice la base de datos. true si hay un descanso activo.
async function actualizarAviso(usuarioId: string): Promise<boolean> {
  const usuario = await obtenerDescanso(usuarioId);
  if (!usuario?.descanso || usuario.descanso.fin <= Date.now()) {
    await Notifications.cancelScheduledNotificationAsync(usuarioId);
    // Usuario borrado: tampoco queda a la vista el que ya había sonado.
    if (!usuario) await Notifications.dismissNotificationAsync(usuarioId);
    return false;
  }
  // Sin sound: el canal usa el sonido por defecto.
  await Notifications.setNotificationChannelAsync(CANAL, {
    name: 'Descanso',
    importance: AndroidImportance.HIGH,
    enableVibrate: true,
    vibrationPattern: [0, 500, 250, 500],
  });
  // Un aviso por usuario: con el mismo identificador, sustituye al anterior.
  await Notifications.scheduleNotificationAsync({
    identifier: usuarioId,
    content: {
      title: `Descanso de ${usuario.nombre} terminado`,
      body: usuario.descanso.ejercicio,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: usuario.descanso.fin,
      channelId: CANAL,
      delivery: 'alarmClock',
    },
  });
  return true;
}

export async function hayPermisoDeAviso(): Promise<boolean> {
  const { status } = await Notifications.getPermissionsAsync();
  return status === PermissionStatus.GRANTED;
}

// Llamar después de cada cambio en el descanso de un usuario, también al renombrarlo o borrarlo.
// false: hay un descanso activo, pero no hay permiso para avisar.
export async function sincronizarAviso(usuarioId: string): Promise<boolean> {
  // De una en una: una lectura antigua no puede programar después de una cancelación.
  const turno = cola.then(() => actualizarAviso(usuarioId));
  cola = turno.catch(() => {});
  if (!(await turno)) {
    return true;
  }
  // Fuera de la cola: el diálogo del sistema no retiene a los demás usuarios.
  const { status } = await Notifications.requestPermissionsAsync();
  return status === PermissionStatus.GRANTED;
}
