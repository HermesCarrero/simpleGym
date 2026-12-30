package com.simplegym.alarma

import android.app.Activity
import android.content.Context
import android.content.Intent
import expo.modules.core.interfaces.Package
import expo.modules.core.interfaces.ReactActivityLifecycleListener

/** Con la app en pantalla, la cuenta y la alarma se ven en ella y no en las notificaciones. */
class AlarmaPackage : Package {
  override fun createReactActivityLifecycleListeners(
    activityContext: Context
  ): List<ReactActivityLifecycleListener> = listOf(object : ReactActivityLifecycleListener {
    override fun onResume(activity: Activity) {
      Avisos.entrarEnApp(activity.applicationContext)
      ServicioAlarma.entrarEnApp()
      pararLaTocada(activity.intent)
    }

    override fun onPause(activity: Activity) {
      Avisos.salirDeApp(activity.applicationContext)
      ServicioAlarma.salirDeApp()
    }

    override fun onNewIntent(intent: Intent?): Boolean {
      pararLaTocada(intent)
      return false
    }
  })

  // Al tocar el aviso se abre la app y se calla su alarma.
  private fun pararLaTocada(intent: Intent?) {
    val id = intent?.getStringExtra(EXTRA_TOCADA) ?: return
    intent.removeExtra(EXTRA_TOCADA)
    ServicioAlarma.parar(id)
  }
}
