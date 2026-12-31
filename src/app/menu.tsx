import { Redirect, router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef, useState } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Actualizacion } from '../components/Actualizacion';
import { Avatar } from '../components/Avatar';
import { Boton } from '../components/Boton';
import { DialogoConfirmacion } from '../components/DialogoConfirmacion';
import { Disco } from '../components/Disco';
import { EstadoCarga } from '../components/EstadoCarga';
import { crearEstilos } from '../components/estilos';
import { fecha, hoyLocal } from '../components/fecha';
import { Fila } from '../components/Fila';
import { tamanoNombre } from '../components/tamanoNombre';
import { useCarga } from '../components/useCarga';
import {
  crearEntrenamiento,
  descartarEntrenamiento,
  guardarUltimaComprobacion,
  listarUsuariosEnCurso,
  obtenerEntrenamientoEnCurso,
  obtenerUltimaComprobacion,
  obtenerUltimoGuardado,
  obtenerUltimoUsuario,
} from '../db';
import { buscarVersion, versionInstalada, type Version } from '../lib/actualizar';
import { sincronizarAviso } from '../lib/descanso';
import { coloresUsuario, fijos, fuentes, medidas, tamanos } from '../theme';

async function leerMenu() {
  const usuario = await obtenerUltimoUsuario();
  if (!usuario) return null;
  const [enCurso, ultimoGuardado] = await Promise.all([
    obtenerEntrenamientoEnCurso(usuario.id),
    obtenerUltimoGuardado(usuario.id),
  ]);
  return { usuario, enCurso, ultimoGuardado };
}

// Valen para todo el arranque: una búsqueda a la vez y, si falla, no se repite.
let buscando = false;
let busquedaFallida = false;

const hayEnCurso = async () => (await listarUsuariosEnCurso()).length > 0;

/** La versión nueva que toca avisar, si la hay. Como mucho una vez al día. */
async function buscarAviso(enfocado: () => boolean): Promise<Version | null> {
  if (!versionInstalada || buscando || busquedaFallida) return null;
  buscando = true;
  try {
    const hoy = hoyLocal();
    if ((await obtenerUltimaComprobacion()) === hoy || (await hayEnCurso())) return null;
    const nueva = await buscarVersion();
    // Si mientras tanto ha cambiado algo, se deja para otra vez.
    if (nueva && ((await hayEnCurso()) || !enfocado())) return null;
    await guardarUltimaComprobacion(hoy);
    return nueva;
  } catch {
    busquedaFallida = true;
    return null;
  } finally {
    buscando = false;
  }
}

const JUNTO_AVATAR = 8 + medidas.avatarMenu;

export default function Menu() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const { datos, error, reintentar } = useCarga(leerMenu);
  const [fallo, setFallo] = useState<string>();
  const [confirmando, setConfirmando] = useState(false);
  // El menú sigue montado debajo de las otras pantallas: se libera siempre.
  const ocupado = useRef(false);
  const [nueva, setNueva] = useState<Version>();
  const enfocado = useRef(false);

  useFocusEffect(
    useCallback(() => {
      enfocado.current = true;
      buscarAviso(() => enfocado.current).then((version) => {
        if (version && enfocado.current) setNueva(version);
      });
      return () => {
        enfocado.current = false;
        // La ventana no puede quedar sobre otra pantalla.
        setNueva(undefined);
      };
    }, [])
  );

  if (datos === null) return <Redirect href="/usuarios" />;
  if (datos === undefined || error) {
    return <EstadoCarga error={error} onReintentar={reintentar} />;
  }
  const { usuario, enCurso, ultimoGuardado } = datos;
  const anchoNombre = width - medidas.margen - JUNTO_AVATAR;
  const fontSize = tamanoNombre(usuario.nombre, anchoNombre / fontScale, {
    maximo: tamanos.nombreMenu,
    minimo: tamanos.nombreMenuMinimo,
  });

  const ejecutar = async (tarea: () => void | Promise<void>, mensaje?: string) => {
    if (ocupado.current) return;
    ocupado.current = true;
    setFallo(undefined);
    try {
      await tarea();
    } catch {
      setFallo(mensaje);
    } finally {
      ocupado.current = false;
    }
  };

  const nuevo = () =>
    ejecutar(async () => {
      await crearEntrenamiento(usuario.id);
      router.navigate('/entrenamiento');
    }, 'No se ha podido empezar el entrenamiento. Inténtalo de nuevo.');

  const descartar = (id: string) => {
    setConfirmando(false);
    ejecutar(async () => {
      await descartarEntrenamiento(usuario.id, id);
      sincronizarAviso(usuario.id).catch(() => {});
      reintentar();
    }, 'No se ha podido descartar el entrenamiento. Inténtalo de nuevo.');
  };

  return (
    <View style={styles.pantalla}>
      <StatusBar style="light" />
      <View
        style={[
          styles.banda,
          {
            backgroundColor: coloresUsuario[usuario.color],
            height: medidas.cabeceraMenu + insets.top,
          },
        ]}
      >
        <View style={styles.disco}>
          <Disco tamano={medidas.discoMenu} />
        </View>
        {usuario.avatar && (
          <View style={styles.avatar}>
            <Avatar avatar={usuario.avatar} tamano={medidas.avatarMenu} />
          </View>
        )}
        <Text
          accessibilityRole="header"
          style={[styles.nombre, usuario.avatar && [styles.nombreConAvatar, { fontSize }]]}
          numberOfLines={1}
          adjustsFontSizeToFit={!usuario.avatar}
        >
          {usuario.nombre}
        </Text>
      </View>
      <ScrollView
        contentContainerStyle={[
          styles.contenido,
          { paddingBottom: insets.bottom + medidas.margen },
        ]}
      >
        {fallo && (
          <Text accessibilityRole="alert" style={styles.error}>
            {fallo}
          </Text>
        )}
        {enCurso ? (
          <View style={styles.enCurso}>
            <View>
              <Text accessibilityRole="header" style={styles.tituloEnCurso}>
                Entrenamiento en curso
              </Text>
              <Text style={styles.fecha}>{fecha(enCurso.inicio)}</Text>
              {enCurso.ejercicios.length > 0 && (
                <Text style={styles.fecha} numberOfLines={2}>
                  {enCurso.ejercicios.map((ejercicio) => ejercicio.nombre).join(', ')}
                </Text>
              )}
            </View>
            <Boton
              texto="Continuar"
              alto={medidas.botonContinuar}
              tamanoTexto={tamanos.botonContinuar}
              onPress={() => ejecutar(() => router.navigate('/entrenamiento'))}
            />
            <Boton texto="Descartar" variante="texto" onPress={() => setConfirmando(true)} />
          </View>
        ) : (
          <Boton
            texto="Nuevo entrenamiento"
            icono="mas"
            alto={medidas.botonGrande}
            tamanoTexto={tamanos.botonGrande}
            onPress={nuevo}
          />
        )}
        <View>
          <Fila
            icono="reloj"
            titulo="Entrenamientos guardados"
            nota={
              ultimoGuardado
                ? `Último: ${fecha(ultimoGuardado).toLowerCase()}`
                : 'Consulta los anteriores'
            }
            onPress={() => ejecutar(() => router.navigate('/guardados'))}
          />
          <Fila
            icono="pesa"
            titulo="Mis ejercicios"
            nota="Marcas y nombres"
            onPress={() => ejecutar(() => router.navigate('/ejercicios'))}
          />
          <Fila
            icono="grafica"
            titulo="Estadísticas"
            nota="Tu progreso en cada ejercicio"
            onPress={() => ejecutar(() => router.navigate('/estadisticas'))}
          />
          <Fila
            icono="ajustes"
            titulo="Opciones"
            nota="Descanso, aspecto, exportar e importar"
            onPress={() => ejecutar(() => router.navigate('/opciones'))}
          />
          <Fila
            icono="usuarios"
            titulo="Cambiar de usuario"
            onPress={() => ejecutar(() => router.navigate('/usuarios'))}
          />
        </View>
      </ScrollView>
      <DialogoConfirmacion
        visible={confirmando && enCurso !== null}
        titulo="¿Descartar el entrenamiento?"
        textoConfirmar="Descartar"
        onConfirmar={() => enCurso && descartar(enCurso.id)}
        onCancelar={() => setConfirmando(false)}
      >
        <Text style={styles.texto}>Se borrará lo que hayas apuntado. No se puede deshacer.</Text>
      </DialogoConfirmacion>
      {nueva && <Actualizacion version={nueva} onCerrar={() => setNueva(undefined)} />}
    </View>
  );
}

const useStyles = crearEstilos((colores) => ({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  banda: { justifyContent: 'flex-end', overflow: 'hidden' },
  disco: { position: 'absolute', right: -90, top: -62 },
  nombre: {
    marginHorizontal: medidas.margen,
    marginBottom: 12,
    color: fijos.blanco,
    fontFamily: fuentes.tituloFuerte,
    fontSize: tamanos.nombreMenu,
  },
  avatar: { position: 'absolute', right: 8, bottom: 0 },
  nombreConAvatar: { marginRight: JUNTO_AVATAR },
  contenido: { padding: medidas.margen, gap: 16 },
  enCurso: { gap: 12 },
  tituloEnCurso: {
    color: colores.tinta,
    fontFamily: fuentes.tituloFuerte,
    fontSize: tamanos.tituloEnCurso,
  },
  fecha: { color: colores.textoSuave, fontFamily: fuentes.texto, fontSize: tamanos.texto },
  texto: { color: colores.tinta, fontFamily: fuentes.texto, fontSize: tamanos.texto },
  error: { color: colores.error, fontFamily: fuentes.textoMedio, fontSize: tamanos.texto },
}));
