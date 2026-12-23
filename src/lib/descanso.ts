import { PermissionStatus } from 'expo';
import * as Notifications from 'expo-notifications';
import {
  AndroidAudioContentType,
  AndroidAudioUsage,
  AndroidImportance,
  AndroidNotificationVisibility,
} from 'expo-notifications';
import notifee, {
  AlarmType,
  AndroidCategory,
  AndroidVisibility,
  TriggerType,
} from 'react-native-notify-kit';

import { obtenerDescanso } from '../db';

// Un canal no cambia de sonido una vez creado: si cambia, lleva otro identificador.
const CANAL = 'alarma';

// Parar lo resuelve Android; sin este manejador, la librería avisa de que falta.
notifee.onBackgroundEvent(async () => {});

let cola: Promise<unknown> = Promise.resolve();

// Deja la alarma como dice la base de datos. true si hay un descanso activo.
async function actualizarAviso(usuarioId: string): Promise<boolean> {
  const usuario = await obtenerDescanso(usuarioId);
  // Cancelado o usuario borrado: quita la programada y la que esté sonando.
  if (!usuario?.descanso) {
    await notifee.cancelNotification(usuarioId);
    return false;
  }
  const { fin, ejercicio } = usuario.descanso;
  // Terminado solo: la alarma sigue sonando hasta que se pare.
  if (fin <= Date.now()) return false;
  await Notifications.deleteNotificationChannelAsync('descanso');
  // El canal lo crea expo-notifications: el de notify-kit usa el volumen de notificaciones.
  await Notifications.setNotificationChannelAsync(CANAL, {
    name: 'Alarma del descanso',
    importance: AndroidImportance.MAX,
    audioAttributes: {
      usage: AndroidAudioUsage.ALARM,
      contentType: AndroidAudioContentType.SONIFICATION,
    },
    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
    enableVibrate: true,
    vibrationPattern: [0, 500, 250, 500],
  });
  // Una alarma por usuario: con el mismo identificador, sustituye a la anterior.
  // Si aún sonaba el descanso anterior, se calla.
  await notifee.cancelNotification(usuarioId);
  await notifee.createTriggerNotification(
    {
      id: usuarioId,
      title: `Descanso de ${usuario.nombre} terminado`,
      body: ejercicio,
      android: {
        channelId: CANAL,
        category: AndroidCategory.ALARM,
        visibility: AndroidVisibility.PUBLIC,
        loopSound: true,
        lightUpScreen: true,
        timeoutAfter: 5 * 60 * 1000,
        autoCancel: true,
        pressAction: { id: 'default' },
        actions: [{ title: 'Parar', pressAction: { id: 'parar' } }],
      },
    },
    {
      type: TriggerType.TIMESTAMP,
      // La librería rechaza una hora pasada, y el descanso puede acabar mientras tanto.
      timestamp: Math.max(fin, Date.now() + 1000),
      alarmManager: { type: AlarmType.SET_ALARM_CLOCK },
    }
  );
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
