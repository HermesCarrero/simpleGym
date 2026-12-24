import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Boton } from '../../components/Boton';
import { Cabecera } from '../../components/Cabecera';
import { EstadoCarga } from '../../components/EstadoCarga';
import { crearEstilos } from '../../components/estilos';
import { fecha } from '../../components/fecha';
import { minutos, mostrarNumero } from '../../components/numeros';
import { useCarga } from '../../components/useCarga';
import { obtenerGuardado, obtenerUltimoUsuario } from '../../db';
import { compartirPdf, guardarPdf } from '../../lib/pdf';
import { coloresUsuario, fuentes, medidas, tamanos } from '../../theme';

export default function DetalleGuardado() {
  const styles = useStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const leer = useCallback(async () => {
    const usuario = await obtenerUltimoUsuario();
    return usuario && { usuario, entrenamiento: await obtenerGuardado(usuario.id, id) };
  }, [id]);
  const { datos, error, reintentar } = useCarga(leer);
  const [fallo, setFallo] = useState<string>();
  const [guardado, setGuardado] = useState(false);
  const ocupado = useRef(false);

  if (datos === null) return <Redirect href="/usuarios" />;
  if (datos === undefined || error) {
    return <EstadoCarga error={error} onReintentar={reintentar} />;
  }
  const { usuario, entrenamiento } = datos;
  if (entrenamiento === null) {
    return (
      <View style={styles.vacio}>
        <StatusBar style="auto" />
        <Text style={[styles.texto, styles.centrado]}>Este entrenamiento ya no existe.</Text>
        <Boton texto="Volver" variante="contorno" onPress={() => router.back()} />
      </View>
    );
  }

  const exportar = async (tarea: () => Promise<void>, mensaje: string) => {
    if (ocupado.current) return;
    ocupado.current = true;
    setFallo(undefined);
    setGuardado(false);
    try {
      await tarea();
    } catch {
      setFallo(mensaje);
    } finally {
      ocupado.current = false;
    }
  };

  return (
    <View style={styles.pantalla}>
      <Cabecera
        color={coloresUsuario[usuario.color]}
        titulo={fecha(entrenamiento.inicio)}
        subtitulo={`Descanso entre series: ${minutos(entrenamiento.descansoSegundos)}`}
        nombreUsuario={usuario.nombre}
        onAtras={() => router.back()}
      />
      <ScrollView
        contentContainerStyle={[styles.contenido, { paddingBottom: insets.bottom + 12 }]}
      >
        {entrenamiento.ejercicios.map((ejercicio) => (
          <View key={ejercicio.id}>
            <Text accessibilityRole="header" style={styles.nombre}>
              {ejercicio.nombre}
            </Text>
            <View style={styles.fila}>
              <Text style={[styles.columna, styles.columnaSerie]}>Serie</Text>
              <Text style={[styles.columna, styles.columnaDato]}>Repeticiones</Text>
              <Text style={[styles.columna, styles.columnaDato]}>Peso (kg)</Text>
            </View>
            {ejercicio.series.map(({ id: serieId, numero, repeticiones, peso }) => (
              <View
                key={serieId}
                accessible
                accessibilityLabel={`Serie ${numero}, ${repeticiones === null ? 'sin repeticiones' : `${repeticiones} repeticiones`}, ${peso === null ? 'sin peso' : `${mostrarNumero(peso)} kilos`}`}
                style={[styles.fila, styles.linea]}
              >
                <Text style={[styles.cifra, styles.columnaSerie]}>{numero}</Text>
                <Text style={[styles.cifra, styles.columnaDato]}>
                  {repeticiones === null ? '–' : repeticiones}
                </Text>
                <Text style={[styles.cifra, styles.columnaDato]}>
                  {peso === null ? 'Sin peso' : mostrarNumero(peso)}
                </Text>
              </View>
            ))}
          </View>
        ))}
        <View style={styles.exportar}>
          {fallo && (
            <Text accessibilityRole="alert" style={styles.error}>
              {fallo}
            </Text>
          )}
          {guardado && (
            <Text accessibilityRole="alert" style={styles.texto}>
              PDF guardado en la carpeta elegida.
            </Text>
          )}
          <Boton
            texto="Compartir PDF"
            variante="contorno"
            icono="exportar"
            onPress={() =>
              exportar(
                () => compartirPdf(usuario, entrenamiento),
                'No se ha podido compartir el PDF. Inténtalo de nuevo.'
              )
            }
          />
          <Boton
            texto="Guardar PDF en el móvil"
            variante="contorno"
            icono="importar"
            onPress={() =>
              exportar(
                async () => setGuardado(await guardarPdf(usuario, entrenamiento)),
                'No se ha podido guardar el PDF. Inténtalo de nuevo.'
              )
            }
          />
        </View>
      </ScrollView>
    </View>
  );
}

const useStyles = crearEstilos((colores) => ({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: medidas.margen, gap: 24 },
  vacio: {
    flex: 1,
    justifyContent: 'center',
    padding: medidas.margen,
    gap: 16,
    backgroundColor: colores.fondo,
  },
  texto: { color: colores.tinta, fontFamily: fuentes.texto, fontSize: tamanos.texto },
  centrado: { textAlign: 'center' },
  error: { color: colores.error, fontFamily: fuentes.textoMedio, fontSize: tamanos.texto },
  exportar: { gap: 16, borderTopWidth: 1, borderTopColor: colores.linea, paddingTop: 24 },
  nombre: {
    color: colores.tinta,
    fontFamily: fuentes.tituloFuerte,
    fontSize: tamanos.tituloSeccion,
  },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 },
  linea: { borderTopWidth: 1, borderTopColor: colores.linea },
  columna: {
    color: colores.textoSuave,
    fontFamily: fuentes.texto,
    fontSize: tamanos.columna,
    textAlign: 'center',
  },
  columnaSerie: { width: medidas.columnaSerie },
  columnaDato: { flex: 1 },
  cifra: {
    color: colores.tinta,
    fontFamily: fuentes.titulo,
    fontSize: tamanos.cifraGuardada,
    textAlign: 'center',
  },
}));
