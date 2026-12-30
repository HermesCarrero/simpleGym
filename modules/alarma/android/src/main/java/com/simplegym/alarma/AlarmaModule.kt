package com.simplegym.alarma

import android.content.Context
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class AlarmaModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private val avisarCambio: () -> Unit = { sendEvent("onCambio") }
  private val avisarCancelada: () -> Unit = { sendEvent("onCancelada") }

  override fun definition() = ModuleDefinition {
    Name("Alarma")

    // Ha cambiado lo que devuelve `sonando`.
    Events("onCambio", "onCancelada")

    OnCreate {
      ServicioAlarma.alCambiar = avisarCambio
      Canceladas.alAnotar = avisarCancelada
    }
    OnDestroy {
      if (ServicioAlarma.alCambiar === avisarCambio) ServicioAlarma.alCambiar = null
      if (Canceladas.alAnotar === avisarCancelada) Canceladas.alAnotar = null
    }

    // fin: ms desde 1970. Con el mismo id, sustituye a la anterior y la calla si suena.
    // Muestra también la cuenta atrás, si hay permiso de notificaciones.
    AsyncFunction("programar") { id: String, fin: Double, nombre: String, ejercicio: String ->
      ServicioAlarma.parar(id)
      Programador.programar(context, id, fin.toLong(), nombre, ejercicio)
    }

    AsyncFunction("cancelar") { id: String ->
      Programador.cancelar(context, id)
      ServicioAlarma.parar(id)
    }

    AsyncFunction("canceladas") { Canceladas.listar(context) }

    AsyncFunction("olvidarCancelada") { id: String, fin: Double ->
      Canceladas.olvidar(context, id, fin.toLong())
    }

    // Lista en JSON: un texto se compara por su valor, y así React sabe si ha cambiado.
    Function("sonando") { ServicioAlarma.sonandoAhora }

    Function("parar") { id: String -> ServicioAlarma.parar(id) }
  }
}
