import { Redirect, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import {
  AppState,
  KeyboardAvoidingView,
  Linking,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BarraDescanso } from '../components/BarraDescanso';
import { Boton } from '../components/Boton';
import { BotonIcono } from '../components/BotonIcono';
import { DialogoConfirmacion } from '../components/DialogoConfirmacion';
import { EstadoCarga } from '../components/EstadoCarga';
import { crearEstilos } from '../components/estilos';
import { fecha } from '../components/fecha';
import { PestanasUsuarios } from '../components/PestanasUsuarios';
import { TarjetaEjercicio } from '../components/TarjetaEjercicio';
import { useCarga } from '../components/useCarga';
import {
  anadirSerie,
  borrarSerie,
  cancelarDescanso,
  elegirUsuario,
  guardarEntrenamiento,
  guardarSerie,
  iniciarDescanso,
  listarDescansos,
  listarUsuariosEnCurso,
  obtenerEntrenamientoEnCurso,
  obtenerUltimasVeces,
  obtenerUltimoUsuario,
  quitarEjercicio,
  type CambioSerie,
  type EjercicioEnCurso,
  type Serie,
} from '../db';
import {
  aplicarCanceladas,
  escucharCanceladas,
  hayPermisoDeAviso,
  sincronizarAviso,
} from '../lib/descanso';
import { coloresUsuario, fijos, fuentes, medidas, tamanos } from '../theme';

async function leerEntrenamiento() {
  // Si falla, se queda para la próxima lectura.
  await aplicarCanceladas().catch(() => {});
  const usuario = await obtenerUltimoUsuario();
  if (!usuario) return null;
  const [entrenamiento, usuarios, descansos, ultimasVeces] = await Promise.all([
    obtenerEntrenamientoEnCurso(usuario.id),
    listarUsuariosEnCurso(),
    listarDescansos(),
    // Es solo una referencia: si falla, se entrena sin ella.
    obtenerUltimasVeces(usuario.id).catch(() => null),
  ]);
  return { usuario, entrenamiento, usuarios, descansos, ultimasVeces };
}

/** Cambio de una serie que no se ha podido guardar. */
type Pendiente = { usuarioId: string; serieId: string; cambio: CambioSerie };

type AGuardar = {
  usuarioId: string;
  id: string;
  conDatos: { id: string; nombre: string; series: number }[];
  sinDatos: { id: string; nombre: string }[];
};

const tieneDatos = (serie: Serie) => serie.repeticiones !== null || serie.peso !== null;

export default function Entrenamiento() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { datos, error, reintentar } = useCarga(leerEntrenamiento);
  useEffect(() => escucharCanceladas(reintentar), [reintentar]);
  const [fallo, setFallo] = useState<string>();
  const [pendientes, setPendientes] = useState<Record<string, Pendiente>>({});
  // Al día aunque no se haya vuelto a pintar: lo consulta el guardado del entrenamiento.
  const sinEscribir = useRef<Record<string, Pendiente>>({});
  const [aGuardar, setAGuardar] = useState<AGuardar>();
  const [quitando, setQuitando] = useState<{ usuarioId: string; ejercicio: EjercicioEnCurso }>();
  const ocupado = useRef(false);

  // Importar los datos del usuario rehace sus series: un cambio pendiente de una que ya no está
  // no se podría guardar nunca.
  useEffect(() => {
    if (!datos?.entrenamiento) return;
    const series = new Set(
      datos.entrenamiento.ejercicios.flatMap((e) => e.series.map((serie) => serie.id))
    );
    const antes = Object.entries(sinEscribir.current);
    const quedan = antes.filter(
      ([, p]) => p.usuarioId !== datos.usuario.id || series.has(p.serieId)
    );
    if (quedan.length === antes.length) return;
    sinEscribir.current = Object.fromEntries(quedan);
    setPendientes(sinEscribir.current);
  }, [datos]);

  // Problema con el aviso del descanso: sin permiso, o el texto del error.
  const [aviso, setAviso] = useState<{ usuarioId: string; error?: string }>();
  const sinPermiso = aviso !== undefined && !aviso.error;

  // Al volver de los ajustes con el permiso concedido, el mensaje sobra: el aviso ya está programado.
  useEffect(() => {
    if (!sinPermiso) return;
    const escucha = AppState.addEventListener('change', (estado) => {
      if (estado !== 'active') return;
      hayPermisoDeAviso().then(
        (permiso) => permiso && setAviso((antes) => (antes?.error ? antes : undefined)),
        () => {}
      );
    });
    return () => escucha.remove();
  }, [sinPermiso]);

  if (datos === null) return <Redirect href="/usuarios" />;
  if (datos === undefined) return <EstadoCarga error={error} onReintentar={reintentar} />;
  const { usuario, entrenamiento, usuarios, descansos, ultimasVeces } = datos;
  if (entrenamiento === null) return <Redirect href="/menu" />;

  const cambiarPendientes = (
    cambiar: (antes: Record<string, Pendiente>) => Record<string, Pendiente>
  ) => {
    sinEscribir.current = cambiar(sinEscribir.current);
    setPendientes(sinEscribir.current);
  };

  const guardar = (pendiente: Pendiente) => {
    const { usuarioId, serieId, cambio } = pendiente;
    const clave = `${serieId} ${Object.keys(cambio)[0]}`;
    guardarSerie(usuarioId, serieId, cambio).then(
      () =>
        cambiarPendientes((antes) => {
          if (!(clave in antes)) return antes;
          const despues = { ...antes };
          delete despues[clave];
          return despues;
        }),
      () => cambiarPendientes((antes) => ({ ...antes, [clave]: pendiente }))
    );
  };

  // Lo escrito y sin guardar manda sobre lo leído.
  const conPendientes = (serie: Serie): Serie =>
    Object.values(pendientes).reduce(
      (s, p) => (p.serieId === s.id ? { ...s, ...p.cambio } : s),
      serie
    );

  const olvidar = (series: string[]) =>
    cambiarPendientes((antes) =>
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
        .some(tieneDatos);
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

  // Sin esperarlo: puede abrir el diálogo de permiso y tardar.
  const avisar = (usuarioId: string, mensaje: string) => {
    setAviso(undefined);
    sincronizarAviso(usuarioId).then(
      (conPermiso) => {
        if (!conPermiso) setAviso({ usuarioId });
      },
      () => setAviso({ usuarioId, error: mensaje })
    );
  };

  const iniciar = (ejercicio: string) =>
    ejecutar(async () => {
      await iniciarDescanso(usuario.id, ejercicio);
      avisar(usuario.id, 'No se ha podido programar el aviso del descanso.');
    }, 'No se ha podido iniciar el descanso. Inténtalo de nuevo.');

  const cancelar = () =>
    ejecutar(async () => {
      await cancelarDescanso(usuario.id);
      avisar(usuario.id, 'No se ha podido cancelar el aviso del descanso.');
    }, 'No se ha podido cancelar el descanso. Inténtalo de nuevo.');

  const hayPendientes = () => Object.keys(sinEscribir.current).length > 0;

  const pedirGuardar = () =>
    ejecutar(async () => {
      // Se relee para que entre lo que se acaba de escribir.
      const actual = await leerEntrenamiento();
      // Con cambios sin guardar basta el aviso de arriba, con su Reintentar.
      if (actual?.usuario.id !== usuario.id || !actual.entrenamiento || hayPendientes()) return;
      const ejercicios = actual.entrenamiento.ejercicios.map(({ id, nombre, series }) => ({
        id,
        nombre,
        series: series.filter(tieneDatos).length,
      }));
      const conDatos = ejercicios.filter((ejercicio) => ejercicio.series > 0);
      if (conDatos.length === 0) {
        setFallo('Apunta al menos una serie para guardar.');
        return;
      }
      setAGuardar({
        usuarioId: usuario.id,
        id: actual.entrenamiento.id,
        conDatos,
        sinDatos: ejercicios.filter((ejercicio) => ejercicio.series === 0),
      });
    }, 'No se ha podido guardar el entrenamiento. Inténtalo de nuevo.');

  // Sin `ejecutar`: al releer ya no habría entrenamiento en curso y saltaría el Redirect.
  const confirmarGuardar = async () => {
    if (!aGuardar || ocupado.current) return;
    if (hayPendientes()) return setAGuardar(undefined);
    ocupado.current = true;
    setFallo(undefined);
    try {
      await guardarEntrenamiento(aGuardar.usuarioId, aGuardar.id);
    } catch {
      ocupado.current = false;
      setAGuardar(undefined);
      setFallo('No se ha podido guardar el entrenamiento. Inténtalo de nuevo.');
      return;
    }
    sincronizarAviso(aGuardar.usuarioId).catch(() => {});
    // El bloqueo no se libera: esta pantalla ya se cierra.
    setAGuardar(undefined);
    router.dismissTo('/menu');
  };

  const sinGuardar = Object.values(pendientes);
  const descanso = descansos[usuario.id];
  // El de otro usuario no se muestra, ni el de permiso si ya no hay descanso.
  const avisoVisible =
    aviso?.usuarioId === usuario.id && (aviso.error || descanso) ? aviso : undefined;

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
            color={fijos.blanco}
            onPress={() => router.back()}
          />
          <Text accessibilityRole="header" style={styles.fecha}>
            {fecha(entrenamiento.inicio)}
          </Text>
          <Boton
            texto="Guardar"
            variante="claro"
            alto={medidas.zonaTactil}
            tamanoTexto={tamanos.botonCabecera}
            onPress={pedirGuardar}
          />
        </View>
        <PestanasUsuarios
          usuarios={usuarios}
          activoId={usuario.id}
          descansos={descansos}
          onElegir={cambiarUsuario}
          onOtro={() => router.navigate('/usuarios')}
        />
      </View>
      {(error || fallo || avisoVisible || sinGuardar.length > 0) && (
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
          {avisoVisible && (
            <>
              <Text accessibilityRole="alert" style={styles.error}>
                {avisoVisible.error ??
                  'simpleGym no tiene permiso para avisarte. La cuenta atrás sigue, pero no sonará al terminar.'}
              </Text>
              {!avisoVisible.error && (
                <Boton
                  texto="Abrir ajustes"
                  variante="contorno"
                  onPress={() =>
                    Linking.openSettings().catch(() =>
                      setFallo('No se han podido abrir los ajustes.')
                    )
                  }
                />
              )}
            </>
          )}
        </View>
      )}
      <KeyboardAvoidingView behavior="padding" style={styles.pantalla}>
        <ScrollView
          key={entrenamiento.id} // al cambiar de usuario, empieza arriba
          contentContainerStyle={[
            styles.contenido,
            // Con la barra de descanso, el margen del sistema lo pone ella.
            { paddingBottom: descanso ? 12 : insets.bottom + 12 },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {entrenamiento.ejercicios.length === 0 && (
            <Text style={styles.texto}>Añade tu primer ejercicio.</Text>
          )}
          {entrenamiento.ejercicios.map((ejercicio) => (
            <TarjetaEjercicio
              key={ejercicio.id}
              ejercicio={{ ...ejercicio, series: ejercicio.series.map(conPendientes) }}
              ultimaVez={ultimasVeces?.[ejercicio.id]}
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
              onDescanso={() => iniciar(ejercicio.nombre)}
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
        {descanso && (
          <BarraDescanso
            key={descanso.fin}
            descanso={descanso}
            nombreUsuario={usuario.nombre}
            onCancelar={cancelar}
            onFin={() => setAviso(undefined)}
          />
        )}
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
      <DialogoConfirmacion
        visible={aGuardar !== undefined}
        titulo="¿Guardar el entrenamiento?"
        textoConfirmar="Guardar entrenamiento"
        textoCancelar="Seguir entrenando"
        onConfirmar={confirmarGuardar}
        onCancelar={() => !ocupado.current && setAGuardar(undefined)}
      >
        <View>
          {aGuardar?.conDatos.map(({ id, nombre, series }) => (
            <Text key={id} style={styles.texto}>
              {nombre}, {series} {series === 1 ? 'serie' : 'series'}.
            </Text>
          ))}
        </View>
        <Text style={styles.texto}>
          Una vez guardado podrás consultarlo, pero no cambiarlo.
        </Text>
        {aGuardar?.sinDatos.map(({ id, nombre }) => (
          <Text key={id} style={styles.texto}>
            {nombre} no tiene datos y no se guardará.
          </Text>
        ))}
      </DialogoConfirmacion>
    </View>
  );
}

const useStyles = crearEstilos((colores) => ({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  banda: { gap: 8 },
  // 8 y no el margen: el hueco del botón de atrás pone el resto.
  titulo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: 8,
    paddingRight: medidas.margen,
  },
  fecha: {
    flex: 1,
    color: fijos.blanco,
    fontFamily: fuentes.tituloFuerte,
    fontSize: tamanos.tituloSeccion,
  },
  avisos: { paddingHorizontal: medidas.margen, paddingTop: 8, gap: 8 },
  contenido: { padding: medidas.margen, gap: 16 },
  texto: { color: colores.tinta, fontFamily: fuentes.texto, fontSize: tamanos.texto },
  error: { color: colores.error, fontFamily: fuentes.textoMedio, fontSize: tamanos.texto },
}));
