package com.simplegym.alarma

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.util.Log
import androidx.core.content.ContextCompat

internal const val EXTRA_ID = "id"
internal const val EXTRA_NOMBRE = "nombre"
internal const val EXTRA_EJERCICIO = "ejercicio"
internal const val EXTRA_FIN = "fin"
internal const val EXTRA_PRIMER_PLANO = "primerPlano"
internal const val EXTRA_TOCADA = "com.simplegym.alarma.TOCADA"
internal const val ETIQUETA = "AlarmaDescanso"

// Los extras no distinguen un PendingIntent de otro; esta dirección sí.
internal fun direccion(id: String): Uri = Uri.fromParts("alarma", id, null)

internal fun abrirApp(context: Context, id: String, parar: Boolean): PendingIntent {
  val intent = context.packageManager.getLaunchIntentForPackage(context.packageName) ?: Intent()
  if (parar) intent.putExtra(EXTRA_TOCADA, id)
  return PendingIntent.getActivity(
    context,
    if (parar) id.hashCode() else 0,
    intent,
    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
  )
}

internal object Programador {
  private fun aviso(context: Context, id: String, nombre: String = "", ejercicio: String = "") =
    PendingIntent.getBroadcast(
      context,
      0,
      Intent(context, ReceptorAlarma::class.java)
        .setData(direccion(id))
        .putExtra(EXTRA_ID, id)
        .putExtra(EXTRA_NOMBRE, nombre)
        .putExtra(EXTRA_EJERCICIO, ejercicio),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

  fun programar(context: Context, id: String, fin: Long, nombre: String, ejercicio: String) {
    val alarmas = context.getSystemService(AlarmManager::class.java)
    val aviso = aviso(context, id, nombre, ejercicio)
    try {
      alarmas.setAlarmClock(
        AlarmManager.AlarmClockInfo(fin, abrirApp(context, id, parar = false)),
        aviso
      )
    } catch (e: SecurityException) {
      // Android 12 deja quitar el permiso de alarma exacta: puede llegar algo tarde.
      Log.w(ETIQUETA, "Sin permiso de alarma exacta", e)
      alarmas.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, fin, aviso)
    }
    Avisos.mostrarCuenta(context, id, fin, nombre, ejercicio)
  }

  fun cancelar(context: Context, id: String) {
    context.getSystemService(AlarmManager::class.java).cancel(aviso(context, id))
    Avisos.quitarCuenta(context, id)
  }
}

/** Las canceladas desde la notificación, hasta que la app lo apunta en su base de datos. */
internal object Canceladas {
  @Volatile
  var alAnotar: (() -> Unit)? = null

  private fun guardadas(context: Context) =
    context.getSharedPreferences("alarma_canceladas", Context.MODE_PRIVATE)

  fun anotar(context: Context, id: String, fin: Long) {
    guardadas(context).edit().putLong(id, fin).commit()
    alAnotar?.invoke()
  }

  /** Por id, cuándo iba a terminar cada una. */
  fun listar(context: Context): Map<String, Double> =
    guardadas(context).all.mapValues { (_, fin) -> (fin as Long).toDouble() }

  fun olvidar(context: Context, id: String, fin: Long) {
    // Puede haberse cancelado otra después.
    if (guardadas(context).getLong(id, 0) == fin) guardadas(context).edit().remove(id).commit()
  }
}

class ReceptorAlarma : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action == ACCION_CANCELAR) {
      val id = intent.getStringExtra(EXTRA_ID) ?: return
      Programador.cancelar(context, id)
      Canceladas.anotar(context, id, intent.getLongExtra(EXTRA_FIN, 0))
      return
    }
    val servicio = Intent(context, ServicioAlarma::class.java).putExtras(intent)
    try {
      // En primer plano hace falta una notificación, y con la app en pantalla sobra.
      if (Avisos.enApp) {
        context.startService(servicio)
      } else {
        ContextCompat.startForegroundService(context, servicio.putExtra(EXTRA_PRIMER_PLANO, true))
      }
    } catch (e: IllegalStateException) {
      // Solo sin alarma exacta: Android no deja sonar, pero al menos se ve el aviso.
      Log.e(ETIQUETA, "No se ha podido iniciar la alarma", e)
      Avisos.mostrarAlarma(context, servicio)
    }
    // Si no, hasta que el servicio arranca se vería en cero.
    intent.getStringExtra(EXTRA_ID)?.let { Avisos.quitarCuenta(context, it) }
  }
}
