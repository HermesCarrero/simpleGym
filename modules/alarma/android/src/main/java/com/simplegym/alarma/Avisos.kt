package com.simplegym.alarma

import android.annotation.SuppressLint
import android.app.Notification
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.os.SystemClock
import android.view.View
import android.widget.RemoteViews
import androidx.core.app.NotificationChannelCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat

internal const val ACCION_CANCELAR = "com.simplegym.alarma.CANCELAR"
internal const val ACCION_PARAR = "com.simplegym.alarma.PARAR"

private class Cuenta(val fin: Long, val nombre: String, val ejercicio: String)

/** La cuenta atrás del descanso y, cuando termina, el aviso con el botón de parar. */
internal object Avisos {
  private const val CANAL_ALARMA = "alarma-3"
  private const val CANAL_CUENTA = "cuenta-atras"

  // Por si la alarma no llegara a saltar: la cuenta no se queda en negativo.
  private const val MARGEN_MS = 5000L

  @Volatile
  var enApp = false
    private set

  // Las que están en marcha, se vean o no.
  private val cuentas = mutableMapOf<String, Cuenta>()

  @Synchronized
  fun entrarEnApp(context: Context) {
    enApp = true
    // Si Android cerró la app, `cuentas` está vacío: se recupera de lo que se ve.
    context.getSystemService(NotificationManager::class.java).activeNotifications.forEach {
      val datos = it.notification.extras
      val id = datos.getString(EXTRA_ID) ?: return@forEach
      cuentas.getOrPut(id) {
        Cuenta(
          datos.getLong(EXTRA_FIN),
          datos.getString(EXTRA_NOMBRE).orEmpty(),
          datos.getString(EXTRA_EJERCICIO).orEmpty()
        )
      }
      NotificationManagerCompat.from(context).cancel(it.id)
    }
  }

  @Synchronized
  fun salirDeApp(context: Context) {
    enApp = false
    cuentas.forEach { (id, cuenta) -> publicarCuenta(context, id, cuenta) }
  }

  // Ninguno suena ni vibra: lo hace el servicio. En silencio, HyperOS calla las notificaciones
  // aunque su canal sea de alarma.
  private fun crearCanal(context: Context, id: String, nombre: String, importancia: Int) {
    NotificationManagerCompat.from(context).createNotificationChannel(
      NotificationChannelCompat.Builder(id, importancia)
        .setName(nombre)
        .setSound(null, null)
        .setVibrationEnabled(false)
        .build()
    )
  }

  private fun vista(context: Context, diseno: Int, titulo: String, texto: String) =
    RemoteViews(context.packageName, diseno).apply {
      setTextViewText(R.id.titulo, titulo)
      setTextViewText(R.id.texto, texto)
    }

  private fun base(context: Context, canal: String, titulo: String, texto: String) =
    NotificationCompat.Builder(context, canal)
      .setSmallIcon(R.drawable.notificacion)
      .setContentTitle(titulo)
      .setContentText(texto)
      .setShowWhen(false)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setStyle(NotificationCompat.DecoratedCustomViewStyle())

  @Synchronized
  fun mostrarCuenta(context: Context, id: String, fin: Long, nombre: String, ejercicio: String) {
    val cuenta = Cuenta(fin, nombre, ejercicio)
    cuentas[id] = cuenta
    if (!enApp) publicarCuenta(context, id, cuenta)
  }

  // La lleva Android: sigue contando con la app cerrada.
  private fun publicarCuenta(context: Context, id: String, cuenta: Cuenta) {
    val queda = cuenta.fin - System.currentTimeMillis()
    if (queda <= 0) return
    // Android puede ocultar en la pantalla de bloqueo las de importancia baja.
    crearCanal(
      context,
      CANAL_CUENTA,
      "Cuenta atrás del descanso",
      NotificationManagerCompat.IMPORTANCE_DEFAULT
    )
    val titulo = "Descanso de ${cuenta.nombre}"
    val cancelar = PendingIntent.getBroadcast(
      context,
      0,
      Intent(context, ReceptorAlarma::class.java)
        .setAction(ACCION_CANCELAR)
        .setData(direccion(id))
        .putExtra(EXTRA_ID, id)
        .putExtra(EXTRA_FIN, cuenta.fin),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
    val vistaCuenta = { diseno: Int, encabezado: String ->
      vista(context, diseno, encabezado, cuenta.ejercicio).apply {
        setChronometerCountDown(R.id.cuenta, true)
        setChronometer(R.id.cuenta, SystemClock.elapsedRealtime() + queda, null, true)
      }
    }
    publicar(
      context,
      idCuenta(id),
      base(context, CANAL_CUENTA, titulo, cuenta.ejercicio)
        .addExtras(
          Bundle().apply {
            putString(EXTRA_ID, id)
            putLong(EXTRA_FIN, cuenta.fin)
            putString(EXTRA_NOMBRE, cuenta.nombre)
            putString(EXTRA_EJERCICIO, cuenta.ejercicio)
          }
        )
        // Plegada, el botón va dentro y solo cabe el nombre. Desplegada, sale la acción.
        .setCustomContentView(
          vistaCuenta(R.layout.cuenta, cuenta.nombre).apply {
            setOnClickPendingIntent(R.id.cancelar, cancelar)
          }
        )
        .setCustomBigContentView(vistaCuenta(R.layout.cuenta_grande, titulo))
        .addAction(0, "Cancelar", cancelar)
        .setContentIntent(abrirApp(context, id, parar = false))
        .setOngoing(true)
        .setOnlyAlertOnce(true)
        .setTimeoutAfter(queda + MARGEN_MS)
        .build()
    )
  }

  @Synchronized
  fun quitarCuenta(context: Context, id: String) {
    cuentas.remove(id)
    NotificationManagerCompat.from(context).cancel(idCuenta(id))
  }

  fun crearAlarma(context: Context, datos: Intent): Notification {
    crearCanal(
      context,
      CANAL_ALARMA,
      "Alarma del descanso",
      NotificationManagerCompat.IMPORTANCE_HIGH
    )
    val id = datos.getStringExtra(EXTRA_ID).orEmpty()
    val titulo = "Descanso de ${datos.getStringExtra(EXTRA_NOMBRE)} terminado"
    val ejercicio = datos.getStringExtra(EXTRA_EJERCICIO).orEmpty()
    val parar = PendingIntent.getService(
      context,
      0,
      Intent(context, ServicioAlarma::class.java)
        .setAction(ACCION_PARAR)
        .setData(direccion(id))
        .putExtra(EXTRA_ID, id),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
    // Plegada, Android no enseña las acciones: el botón va dentro. Desplegada, ya sale la acción.
    val plegada = vista(context, R.layout.terminado, titulo, ejercicio).apply {
      setOnClickPendingIntent(R.id.parar, parar)
    }
    val desplegada = vista(context, R.layout.terminado, titulo, ejercicio).apply {
      setViewVisibility(R.id.parar, View.GONE)
    }
    return base(context, CANAL_ALARMA, titulo, ejercicio)
      .setCustomContentView(plegada)
      .setCustomBigContentView(desplegada)
      .setCustomHeadsUpContentView(desplegada)
      .setCategory(NotificationCompat.CATEGORY_ALARM)
      .setPriority(NotificationCompat.PRIORITY_MAX)
      .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
      .setAutoCancel(true)
      .setContentIntent(abrirApp(context, id, parar = true))
      // Desde Android 14 se puede descartar deslizando: también la calla.
      .setDeleteIntent(parar)
      .addAction(0, "Parar", parar)
      .build()
  }

  fun mostrarAlarma(context: Context, datos: Intent) {
    publicar(context, datos.getStringExtra(EXTRA_ID).hashCode(), crearAlarma(context, datos))
  }

  fun quitarAlarma(context: Context, id: String) {
    NotificationManagerCompat.from(context).cancel(id.hashCode())
  }

  private fun idCuenta(id: String) = "$id-cuenta".hashCode()

  @SuppressLint("MissingPermission")
  private fun publicar(context: Context, id: Int, aviso: Notification) {
    val gestor = NotificationManagerCompat.from(context)
    if (gestor.areNotificationsEnabled()) gestor.notify(id, aviso)
  }
}
