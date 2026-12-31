package com.simplegym.actualizador

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Lo que responde el instalador de Android. No exportado: solo le llega el PendingIntent propio. */
class ReceptorInstalacion : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    alResponder?.invoke(intent)
  }

  companion object {
    var alResponder: ((Intent) -> Unit)? = null
  }
}
