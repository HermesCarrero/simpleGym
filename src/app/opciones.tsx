import { Redirect, router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Actualizacion } from '../components/Actualizacion';
import { Aspecto } from '../components/Aspecto';
import { Boton } from '../components/Boton';
import { Cabecera } from '../components/Cabecera';
import { DuracionDescanso, type DuracionDescansoRef } from '../components/DuracionDescanso';
import { EstadoCarga } from '../components/EstadoCarga';
import { ImportarDatos } from '../components/ImportarDatos';
import { crearEstilos } from '../components/estilos';
import { hoyLocal } from '../components/fecha';
import { useCarga } from '../components/useCarga';
import {
  guardarUltimaComprobacion,
  obtenerDuracionDescanso,
  obtenerTema,
  obtenerUltimoUsuario,
} from '../db';
import { buscarVersion, versionInstalada, type Version } from '../lib/actualizar';
import { compartirDatos, guardarEnMovil } from '../lib/exportar';
import { coloresUsuario, fuentes, medidas, tamanos } from '../theme';

// Sube con cada importación, para que la rueda se vuelva a montar con lo importado.
let importaciones = 0;

async function leerOpciones() {
  const usuario = await obtenerUltimoUsuario();
  if (!usuario) return null;
  const [segundos, tema] = await Promise.all([
    obtenerDuracionDescanso(usuario.id),
    obtenerTema(),
  ]);
  return { usuario, segundos, tema, version: importaciones };
}

export default function Opciones() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { datos, error, reintentar } = useCarga(leerOpciones);
  const [fallo, setFallo] = useState<string>();
  const [guardado, setGuardado] = useState(false);
  const duracion = useRef<DuracionDescansoRef>(null);
  const ocupado = useRef(false);
  const [busqueda, setBusqueda] = useState<'buscando' | 'alDia' | 'fallo'>();
  const [nueva, setNueva] = useState<Version>();
  const abierta = useRef(true);

  useEffect(() => {
    abierta.current = true;
    return () => {
      abierta.current = false;
    };
  }, []);

  if (datos === null) return <Redirect href="/usuarios" />;
  if (datos === undefined || error) {
    return <EstadoCarga error={error} onReintentar={reintentar} />;
  }
  const { usuario, segundos, tema, version } = datos;

  const exportar = async (tarea: () => Promise<void>, mensaje: string) => {
    if (ocupado.current) return;
    ocupado.current = true;
    setFallo(undefined);
    setGuardado(false);
    try {
      duracion.current?.guardarPendiente();
      await tarea();
    } catch {
      setFallo(mensaje);
    } finally {
      ocupado.current = false;
    }
  };

  const buscar = async () => {
    setBusqueda('buscando');
    try {
      const version = await buscarVersion();
      // Si se ha salido, no se ha visto el resultado: que lo avise el menú.
      if (!abierta.current) return;
      guardarUltimaComprobacion(hoyLocal()).catch(() => {});
      setNueva(version ?? undefined);
      setBusqueda(version ? undefined : 'alDia');
    } catch {
      setBusqueda('fallo');
    }
  };

  return (
    <View style={styles.pantalla}>
      <Cabecera
        color={coloresUsuario[usuario.color]}
        titulo="Opciones"
        nombreUsuario={usuario.nombre}
        onAtras={() => router.back()}
      />
      <ScrollView
        contentContainerStyle={[
          styles.contenido,
          { paddingBottom: insets.bottom + medidas.margen },
        ]}
      >
        <DuracionDescanso
          key={`${usuario.id}-${version}`}
          ref={duracion}
          usuario={usuario}
          inicial={segundos}
        />
        <View style={styles.separador} />
        <Aspecto color={coloresUsuario[usuario.color]} inicial={tema} />
        <View style={styles.separador} />
        <View style={styles.seccion}>
          <Text accessibilityRole="header" style={styles.titulo}>
            Exportar datos
          </Text>
          <Text style={styles.texto}>
            Crea un archivo con los datos de {usuario.nombre} para guardarlo o pasarlo a otro
            móvil. No incluye el entrenamiento en curso.
          </Text>
          <Text style={styles.texto}>
            El archivo no va cifrado: quien lo tenga puede leer los datos.
          </Text>
          {fallo && (
            <Text accessibilityRole="alert" style={styles.error}>
              {fallo}
            </Text>
          )}
          {guardado && (
            <Text accessibilityRole="alert" style={styles.hecho}>
              Archivo guardado en la carpeta elegida.
            </Text>
          )}
          <Boton
            texto="Guardar en el móvil"
            variante="contorno"
            icono="importar"
            onPress={() =>
              exportar(
                async () => setGuardado(await guardarEnMovil(usuario.id)),
                'No se ha podido guardar el archivo. Inténtalo de nuevo.'
              )
            }
          />
          <Boton
            texto="Compartir"
            variante="contorno"
            icono="exportar"
            onPress={() =>
              exportar(
                () => compartirDatos(usuario.id),
                'No se han podido exportar los datos. Inténtalo de nuevo.'
              )
            }
          />
        </View>
        <View style={styles.separador} />
        <View style={styles.seccion}>
          <Text accessibilityRole="header" style={styles.titulo}>
            Importar datos
          </Text>
          <Text style={styles.texto}>Abre un archivo creado con simpleGym.</Text>
          <ImportarDatos
            texto="Importar"
            antes={() => duracion.current?.guardarPendiente()}
            onImportado={() => {
              importaciones += 1;
              reintentar();
            }}
          />
        </View>
        {versionInstalada && (
          <>
            <View style={styles.separador} />
            <View style={styles.seccion}>
              <Text accessibilityRole="header" style={styles.titulo}>
                Versión
              </Text>
              <Text style={styles.texto}>simpleGym {versionInstalada}</Text>
              {busqueda === 'alDia' && (
                <Text accessibilityRole="alert" style={styles.hecho}>
                  Ya tienes la última versión.
                </Text>
              )}
              {busqueda === 'fallo' && (
                <Text accessibilityRole="alert" style={styles.error}>
                  No se ha podido comprobar. Revisa la conexión e inténtalo de nuevo.
                </Text>
              )}
              <Boton
                texto={busqueda === 'buscando' ? 'Buscando…' : 'Buscar actualizaciones'}
                variante="contorno"
                desactivado={busqueda === 'buscando'}
                onPress={buscar}
              />
            </View>
          </>
        )}
      </ScrollView>
      {nueva && (
        <Actualizacion
          version={nueva}
          antes={() => duracion.current?.guardarPendiente()}
          onCerrar={() => setNueva(undefined)}
        />
      )}
    </View>
  );
}

const useStyles = crearEstilos((colores) => ({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: medidas.margen },
  separador: { height: 1, backgroundColor: colores.linea, marginVertical: 22 },
  seccion: { gap: 16 },
  titulo: {
    color: colores.tinta,
    fontFamily: fuentes.tituloFuerte,
    fontSize: tamanos.tituloSeccion,
  },
  texto: { color: colores.textoSuave, fontFamily: fuentes.texto, fontSize: tamanos.texto },
  hecho: { color: colores.tinta, fontFamily: fuentes.texto, fontSize: tamanos.texto },
  error: { color: colores.error, fontFamily: fuentes.textoMedio, fontSize: tamanos.texto },
}));
