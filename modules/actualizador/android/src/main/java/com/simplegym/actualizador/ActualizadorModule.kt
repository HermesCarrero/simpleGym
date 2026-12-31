package com.simplegym.actualizador

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInfo
import android.content.pm.PackageInstaller
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.security.MessageDigest
import kotlin.concurrent.thread

private const val ERROR = "ERR_ACTUALIZAR"

// Margen para que llegue la respuesta después de volver a la app. Es amplio porque
// Play Protect puede tardar en analizar una instalación ya aceptada.
private const val ESPERA_MS = 30_000L

class ActualizadorModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  // Todo este estado se toca solo en el hilo principal.
  private val principal = Handler(Looper.getMainLooper())
  private var promesa: Promise? = null // hay una instalación en marcha
  private var sesion = -1
  private var enPantalla = true
  private var dialogo: Intent? = null // la confirmación del sistema, aún sin mostrar
  private var preguntando = false

  // Volvió a la app y Android no ha respondido: el diálogo se cerró sin contestar.
  // No se abandona la sesión: si se aceptó, la instalación sigue; la limpia el siguiente intento.
  private val sinRespuesta = Runnable { terminar()?.resolve("rechazada") }

  override fun definition() = ModuleDefinition {
    Name("Actualizador")

    Constant("version") { paquete().versionName }

    Function("puedeInstalar") {
      Build.VERSION.SDK_INT < 26 || context.packageManager.canRequestPackageInstalls()
    }

    Function("abrirAjuste") {
      if (Build.VERSION.SDK_INT >= 26) {
        val ajuste = Intent(
          Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
          Uri.parse("package:${context.packageName}")
        )
        context.startActivity(ajuste.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      }
    }

    // ruta: URI del APK. sha256: 64 cifras hexadecimales.
    AsyncFunction("instalar") { ruta: String, sha256: String, promise: Promise ->
      if (promesa != null) {
        promise.reject(ERROR, "Ya hay una instalación en marcha", null)
      } else {
        promesa = promise
        val contexto = context.applicationContext
        thread {
          try {
            preparar(contexto, File(requireNotNull(Uri.parse(ruta).path)), sha256)
          } catch (e: Exception) {
            principal.post { fallar(e.message, e) }
          }
        }
      }
    }.runOnQueue(Queues.MAIN)

    OnCreate { ReceptorInstalacion.alResponder = ::responder }
    OnDestroy { ReceptorInstalacion.alResponder = null }

    OnActivityEntersForeground {
      enPantalla = true
      if (dialogo != null) preguntar()
      else if (preguntando) principal.postDelayed(sinRespuesta, ESPERA_MS)
    }

    OnActivityEntersBackground {
      enPantalla = false
      principal.removeCallbacks(sinRespuesta)
    }
  }

  private fun paquete(): PackageInfo =
    context.packageManager.getPackageInfo(context.packageName, 0)

  @Suppress("DEPRECATION")
  private fun codigo(info: PackageInfo): Long =
    if (Build.VERSION.SDK_INT >= 28) info.longVersionCode else info.versionCode.toLong()

  // Fuera del hilo principal. Si algo falla, abandona la sesión.
  private fun preparar(contexto: Context, apk: File, sha256: String) {
    val instalador = contexto.packageManager.packageInstaller
    // Restos de intentos sin respuesta.
    instalador.mySessions.forEach { runCatching { instalador.abandonSession(it.sessionId) } }

    val parametros = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL)
    parametros.setAppPackageName(contexto.packageName)
    val id = instalador.createSession(parametros)
    try {
      instalador.openSession(id).use { abierta ->
        // El resumen es de los mismos bytes que se copian a la sesión.
        val resumen = MessageDigest.getInstance("SHA-256")
        apk.inputStream().use { entrada ->
          abierta.openWrite("simpleGym.apk", 0, apk.length()).use { salida ->
            val trozo = ByteArray(64 * 1024)
            while (true) {
              val leidos = entrada.read(trozo)
              if (leidos < 0) break
              resumen.update(trozo, 0, leidos)
              salida.write(trozo, 0, leidos)
            }
            abierta.fsync(salida)
          }
        }
        val calculado = resumen.digest().joinToString("") { "%02x".format(it) }
        check(calculado.equals(sha256, ignoreCase = true)) { "El archivo descargado no coincide" }

        val nuevo = contexto.packageManager.getPackageArchiveInfo(apk.path, 0)
        checkNotNull(nuevo) { "El archivo no es un APK válido" }
        check(nuevo.packageName == contexto.packageName) { "El APK es de otra aplicación" }
        check(codigo(nuevo) > codigo(paquete())) { "El APK no es una versión más nueva" }

        // Mutable: el instalador añade el resultado. Explícito, al receptor propio.
        val respuesta = PendingIntent.getBroadcast(
          contexto,
          id,
          Intent(contexto, ReceptorInstalacion::class.java),
          PendingIntent.FLAG_UPDATE_CURRENT or
            if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0
        )
        // Se apunta antes de que pueda llegar la respuesta.
        principal.post { sesion = id }
        abierta.commit(respuesta.intentSender)
      }
    } catch (e: Exception) {
      runCatching { instalador.abandonSession(id) }
      throw e
    }
  }

  @Suppress("DEPRECATION")
  private fun responder(intent: Intent) {
    if (promesa == null || intent.getIntExtra(PackageInstaller.EXTRA_SESSION_ID, -1) != sesion) return
    when (val estado = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)) {
      PackageInstaller.STATUS_PENDING_USER_ACTION -> {
        principal.removeCallbacks(sinRespuesta)
        dialogo = intent.getParcelableExtra(Intent.EXTRA_INTENT)
        if (dialogo == null) fallar("Android no ha dado la pantalla de confirmación")
        // En segundo plano Android no deja abrirlo: espera a que se vuelva.
        else if (enPantalla) preguntar()
      }
      PackageInstaller.STATUS_SUCCESS -> terminar()?.resolve("instalada")
      PackageInstaller.STATUS_FAILURE_ABORTED -> {
        abandonar()
        terminar()?.resolve("rechazada")
      }
      else -> fallar(
        intent.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE) ?: "Error de instalación $estado"
      )
    }
  }

  private fun preguntar() {
    val intent = dialogo ?: return
    val actividad = appContext.currentActivity ?: return
    dialogo = null
    preguntando = true
    try {
      actividad.startActivity(intent)
    } catch (e: Exception) {
      fallar(e.message, e)
    }
  }

  private fun abandonar() {
    val contexto = appContext.reactContext ?: return
    runCatching { contexto.packageManager.packageInstaller.abandonSession(sesion) }
  }

  private fun fallar(mensaje: String?, causa: Throwable? = null) {
    abandonar()
    terminar()?.reject(ERROR, mensaje, causa)
  }

  // Deja todo listo para otra instalación. La promesa se contesta una sola vez.
  private fun terminar(): Promise? {
    principal.removeCallbacks(sinRespuesta)
    val pendiente = promesa
    promesa = null
    sesion = -1
    dialogo = null
    preguntando = false
    return pendiente
  }
}
