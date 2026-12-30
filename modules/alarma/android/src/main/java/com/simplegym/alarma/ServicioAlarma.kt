package com.simplegym.alarma

import android.app.Service
import android.content.Intent
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.MediaPlayer
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.os.Vibrator
import android.util.Log
import androidx.core.app.ServiceCompat
import org.json.JSONArray
import org.json.JSONObject

private const val LIMITE_MS = 5 * 60 * 1000L

/** Suena y vibra por el canal de alarmas mientras quede algún descanso terminado sin parar. */
class ServicioAlarma : Service() {
  // En orden de llegada: el aviso del primero es el del servicio. Con la app en pantalla no hay avisos.
  private val sonando = LinkedHashMap<String, Intent>()
  private var delServicio: String? = null
  private var ultimoArranque = 0
  private var reproductor: MediaPlayer? = null
  private var despierto: PowerManager.WakeLock? = null

  private val atributos = AudioAttributes.Builder()
    .setUsage(AudioAttributes.USAGE_ALARM)
    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
    .build()

  private val foco = AudioManager.OnAudioFocusChangeListener {}

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onCreate() {
    super.onCreate()
    actual = this
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    ultimoArranque = startId
    val id = intent?.getStringExtra(EXTRA_ID)
    when {
      id == null -> if (sonando.isEmpty()) stopSelf(startId)
      intent.action == ACCION_PARAR -> quitar(id)
      else -> anadir(id, intent)
    }
    return START_NOT_STICKY
  }

  private fun anadir(id: String, datos: Intent) {
    sonando[id] = datos
    // Si se arrancó en primer plano, Android exige startForeground aunque la app se acabe de abrir.
    if (!Avisos.enApp || datos.getBooleanExtra(EXTRA_PRIMER_PLANO, false)) {
      ponerEnPrimerPlano()
      if (id != delServicio) Avisos.mostrarAlarma(this, datos)
      encenderPantalla()
    }
    if (Avisos.enApp) ocultarAvisos()
    if (reproductor == null) sonar()
    principal.removeCallbacksAndMessages(claveLimite(id))
    principal.postAtTime({ quitar(id) }, claveLimite(id), SystemClock.uptimeMillis() + LIMITE_MS)
    publicarCambio()
  }

  private fun quitar(id: String) {
    sonando.remove(id)
    publicarCambio()
    principal.removeCallbacksAndMessages(claveLimite(id))
    if (sonando.isEmpty()) {
      ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
      Avisos.quitarAlarma(this, id)
      // Con el número, no se para si ya viene de camino otra alarma.
      stopSelf(ultimoArranque)
      return
    }
    // El aviso del servicio no se puede quitar sin pasarle el puesto a otro.
    if (id == delServicio) ponerEnPrimerPlano()
    Avisos.quitarAlarma(this, id)
  }

  private fun ponerEnPrimerPlano() {
    val (id, datos) = sonando.entries.first()
    delServicio = id
    try {
      startForeground(id.hashCode(), Avisos.crearAlarma(this, datos))
    } catch (e: IllegalStateException) {
      // Al salir de la app Android aún lo permite. Si no, sigue sonando mientras la deje viva.
      Log.e(ETIQUETA, "No se ha podido pasar a primer plano", e)
      Avisos.mostrarAlarma(this, datos)
    }
  }

  private fun mostrarAvisos() {
    if (sonando.isEmpty()) return
    ponerEnPrimerPlano()
    sonando.forEach { (id, datos) -> if (id != delServicio) Avisos.mostrarAlarma(this, datos) }
  }

  private fun ocultarAvisos() {
    ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
    delServicio = null
    sonando.keys.forEach { Avisos.quitarAlarma(this, it) }
  }

  private fun publicarCambio() {
    val lista = sonando.map { (id, datos) ->
      JSONObject()
        .put("id", id)
        .put("nombre", datos.getStringExtra(EXTRA_NOMBRE))
        .put("ejercicio", datos.getStringExtra(EXTRA_EJERCICIO))
    }
    sonandoAhora = JSONArray(lista).toString()
    alCambiar?.invoke()
  }

  private fun sonar() {
    despierto = getSystemService(PowerManager::class.java)
      .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "simplegym:alarma")
      .apply {
        setReferenceCounted(false)
        acquire(2 * LIMITE_MS)
      }
    val audio = getSystemService(AudioManager::class.java)
    // Pausa la música mientras suena; después se reanuda.
    @Suppress("DEPRECATION")
    audio.requestAudioFocus(foco, AudioManager.STREAM_ALARM, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
    reproductor = MediaPlayer.create(this, R.raw.alarma_descanso, atributos, audio.generateAudioSessionId())
      ?.apply {
        isLooping = true
        start()
      }
    if (reproductor == null) Log.e(ETIQUETA, "No se ha podido reproducir el sonido")
    // En desuso, pero es la única forma que vale desde Android 7.
    @Suppress("DEPRECATION")
    getSystemService(Vibrator::class.java).vibrate(longArrayOf(0, 500, 500), 0, atributos)
  }

  @Suppress("DEPRECATION")
  private fun encenderPantalla() {
    getSystemService(PowerManager::class.java)
      .newWakeLock(
        PowerManager.FULL_WAKE_LOCK or
          PowerManager.ACQUIRE_CAUSES_WAKEUP or
          PowerManager.ON_AFTER_RELEASE,
        "simplegym:pantalla"
      )
      .acquire(3000)
  }

  override fun onDestroy() {
    actual = null
    sonando.keys.forEach { Avisos.quitarAlarma(this, it) }
    sonando.keys.forEach { principal.removeCallbacksAndMessages(claveLimite(it)) }
    sonando.clear()
    publicarCambio()
    reproductor?.release()
    getSystemService(Vibrator::class.java).cancel()
    @Suppress("DEPRECATION")
    getSystemService(AudioManager::class.java).abandonAudioFocus(foco)
    despierto?.release()
    super.onDestroy()
  }

  companion object {
    private val principal = Handler(Looper.getMainLooper())
    private var actual: ServicioAlarma? = null

    @Volatile
    var sonandoAhora = "[]"
      private set

    @Volatile
    var alCambiar: (() -> Unit)? = null

    // Handler compara las claves por identidad.
    private fun claveLimite(id: String): String = "limite:$id".intern()

    /** Se puede llamar desde cualquier hilo. */
    fun parar(id: String) {
      principal.post { actual?.quitar(id) }
    }

    // Los dos, desde el hilo principal.
    fun entrarEnApp() {
      actual?.ocultarAvisos()
    }

    fun salirDeApp() {
      actual?.mostrarAvisos()
    }
  }
}
