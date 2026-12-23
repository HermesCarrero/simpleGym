import { Redirect, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Boton } from '../components/Boton';
import { BotonIcono } from '../components/BotonIcono';
import { DialogoConfirmacion } from '../components/DialogoConfirmacion';
import { EstadoCarga } from '../components/EstadoCarga';
import { fecha } from '../components/fecha';
import { PestanasUsuarios } from '../components/PestanasUsuarios';
import { TarjetaEjercicio } from '../components/TarjetaEjercicio';
import { useCarga } from '../components/useCarga';
import {
  anadirSerie,
  borrarSerie,
  elegirUsuario,
  guardarSerie,
  listarUsuariosEnCurso,
  obtenerEntrenamientoEnCurso,
  obtenerUltimoUsuario,
  quitarEjercicio,
  type CambioSerie,
  type EjercicioEnCurso,
  type Serie,
} from '../db';
import { colores, coloresUsuario, fuentes, medidas, tamanos } from '../theme';

async function leerEntrenamiento() {
  const usuario = await obtenerUltimoUsuario();
  if (!usuario) return null;
  const [entrenamiento, usuarios] = await Promise.all([
    obtenerEntrenamientoEnCurso(usuario.id),
    listarUsuariosEnCurso(),
  ]);
  return { usuario, entrenamiento, usuarios };
}

/** Cambio de una serie que no se ha podido guardar. */
type Pendiente = { usuarioId: string; serieId: string; cambio: CambioSerie };

export default function Entrenamiento() {
  const insets = useSafeAreaInsets();
  const { datos, error, reintentar } = useCarga(leerEntrenamiento);
  const [fallo, setFallo] = useState<string>();
  const [pendientes, setPendientes] = useState<Record<string, Pendiente>>({});
  const [quitando, setQuitando] = useState<{ usuarioId: string; ejercicio: EjercicioEnCurso }>();
  const ocupado = useRef(false);

  if (datos === null) return <Redirect href="/usuarios" />;
  if (datos === undefined) return <EstadoCarga error={error} onReintentar={reintentar} />;
  const { usuario, entrenamiento, usuarios } = datos;
  if (entrenamiento === null) return <Redirect href="/menu" />;

  const guardar = (pendiente: Pendiente) => {
    const { usuarioId, serieId, cambio } = pendiente;
    const clave = `${serieId} ${Object.keys(cambio)[0]}`;
    guardarSerie(usuarioId, serieId, cambio).then(
      () =>
        setPendientes((antes) => {
          if (!(clave in antes)) return antes;
          const despues = { ...antes };
          delete despues[clave];
          return despues;
        }),
      () => setPendientes((antes) => ({ ...antes, [clave]: pendiente }))
    );
  };

  // Lo escrito y sin guardar manda sobre lo leído.
  const conPendientes = (serie: Serie): Serie =>
    Object.values(pendientes).reduce(
      (s, p) => (p.serieId === s.id ? { ...s, ...p.cambio } : s),
      serie
    );

  const olvidar = (series: string[]) =>
    setPendientes((antes) =>
      Object.fromEntries(Object.entries(antes).filter(([, p]) => !series.includes(p.serieId)))
    );

  const ejecutar = async (tarea: () => Promise<void>, mensaje: string) => {
    if (ocupado.current) return;
    ocupado.current = true;
    setFallo(undefined);
    try {
      await tarea();
      reintentar();
    } catch {
      setFallo(mensaje);
    } finally {
      ocupado.current = false;
    }
  };

  const cambiarUsuario = (id: string) => {
    if (id === usuario.id) return;
    ejecutar(() => elegirUsuario(id), 'No se ha podido cambiar de usuario. Inténtalo de nuevo.');
  };

  const otroUsuario = () => {
    if (router.canDismiss()) router.dismissAll();
    router.replace('/usuarios');
  };

  const quitar = async (usuarioId: string, ejercicio: EjercicioEnCurso) => {
    await quitarEjercicio(usuarioId, ejercicio.id);
    olvidar(ejercicio.series.map((serie) => serie.id));
  };

  const pedirQuitar = (ejercicioId: string) =>
    ejecutar(async () => {
      // Se relee para contar lo que se acaba de escribir.
      const actual = await obtenerEntrenamientoEnCurso(usuario.id);
      const ejercicio = actual?.ejercicios.find((e) => e.id === ejercicioId);
      if (!ejercicio) return;
      const conDatos = ejercicio.series
        .map(conPendientes)
        .some((serie) => serie.repeticiones !== null || serie.peso !== null);
      if (conDatos) setQuitando({ usuarioId: usuario.id, ejercicio });
      else await quitar(usuario.id, ejercicio);
    }, 'No se ha podido quitar el ejercicio. Inténtalo de nuevo.');

  const confirmarQuitar = () => {
    if (!quitando) return;
    setQuitando(undefined);
    ejecutar(
      () => quitar(quitando.usuarioId, quitando.ejercicio),
      'No se ha podido quitar el ejercicio. Inténtalo de nuevo.'
    );
  };

  const sinGuardar = Object.values(pendientes);

  return (
    <View style={styles.pantalla}>
      <StatusBar style="light" />
      <View
        style={[
          styles.banda,
          { backgroundColor: coloresUsuario[usuario.color], paddingTop: insets.top + 8 },
        ]}
      >
        <View style={styles.titulo}>
          <BotonIcono
            icono="atras"
            etiqueta="Atrás"
            color={colores.fondo}
            onPress={() => router.back()}
          />
          <Text accessibilityRole="header" style={styles.fecha}>
            {fecha(entrenamiento.inicio)}
          </Text>
        </View>
        <PestanasUsuarios
          usuarios={usuarios}
          activoId={usuario.id}
          onElegir={cambiarUsuario}
          onOtro={otroUsuario}
        />
      </View>
      {(error || fallo || sinGuardar.length > 0) && (
        <View style={styles.avisos}>
          {sinGuardar.length > 0 && (
            <>
              <Text accessibilityRole="alert" style={styles.error}>
                No se ha podido guardar
              </Text>
              <Boton
                texto="Reintentar"
                variante="contorno"
                onPress={() => sinGuardar.forEach(guardar)}
              />
            </>
          )}
          {error && (
            <>
              <Text accessibilityRole="alert" style={styles.error}>
                No se han podido leer los datos.
              </Text>
              <Boton texto="Volver a leer" variante="contorno" onPress={reintentar} />
            </>
          )}
          {fallo && (
            <Text accessibilityRole="alert" style={styles.error}>
              {fallo}
            </Text>
          )}
        </View>
      )}
      <KeyboardAvoidingView behavior="padding" style={styles.pantalla}>
        <ScrollView
          key={entrenamiento.id} // al cambiar de usuario, empieza arriba
          contentContainerStyle={[styles.contenido, { paddingBottom: insets.bottom + 12 }]}
          keyboardShouldPersistTaps="handled"
        >
          {entrenamiento.ejercicios.length === 0 && (
            <Text style={styles.texto}>Añade tu primer ejercicio.</Text>
          )}
          {entrenamiento.ejercicios.map((ejercicio) => (
            <TarjetaEjercicio
              key={ejercicio.id}
              ejercicio={{ ...ejercicio, series: ejercicio.series.map(conPendientes) }}
              onCambio={(serieId, cambio) => guardar({ usuarioId: usuario.id, serieId, cambio })}
              onBorrarSerie={(serieId) =>
                ejecutar(async () => {
                  await borrarSerie(usuario.id, serieId);
                  olvidar([serieId]);
                }, 'No se ha podido borrar la serie. Inténtalo de nuevo.')
              }
              onAnadirSerie={() =>
                ejecutar(
                  () => anadirSerie(usuario.id, ejercicio.id),
                  'No se ha podido añadir la serie. Inténtalo de nuevo.'
                )
              }
              onQuitar={() => pedirQuitar(ejercicio.id)}
            />
          ))}
          <Boton
            texto="Añadir ejercicio"
            icono="mas"
            variante="contorno"
            onPress={() =>
              router.navigate({ pathname: '/ejercicio-nuevo', params: { usuarioId: usuario.id } })
            }
          />
        </ScrollView>
      </KeyboardAvoidingView>
      <DialogoConfirmacion
        visible={quitando !== undefined}
        titulo={`¿Quitar ${quitando?.ejercicio.nombre}?`}
        textoConfirmar="Quitar ejercicio"
        onConfirmar={confirmarQuitar}
        onCancelar={() => setQuitando(undefined)}
      >
        <Text style={styles.texto}>Se borrarán sus series. No se puede deshacer.</Text>
      </DialogoConfirmacion>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  banda: { gap: 8 },
  // 8 y no el margen: el hueco del botón de atrás pone el resto.
  titulo: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8 },
  fecha: {
    flex: 1,
    color: colores.fondo,
    fontFamily: fuentes.tituloFuerte,
    fontSize: tamanos.tituloSeccion,
  },
  avisos: { paddingHorizontal: medidas.margen, paddingTop: 8, gap: 8 },
  contenido: { padding: medidas.margen, gap: 16 },
  texto: { color: colores.tinta, fontFamily: fuentes.texto, fontSize: tamanos.texto },
  error: { color: colores.error, fontFamily: fuentes.textoMedio, fontSize: tamanos.texto },
});
