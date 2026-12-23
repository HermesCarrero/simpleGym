import { Redirect, router } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Boton } from '../components/Boton';
import { Cabecera } from '../components/Cabecera';
import { DuracionDescanso, type DuracionDescansoRef } from '../components/DuracionDescanso';
import { EstadoCarga } from '../components/EstadoCarga';
import { useCarga } from '../components/useCarga';
import { obtenerDuracionDescanso, obtenerUltimoUsuario } from '../db';
import { exportarDatos } from '../lib/exportar';
import { colores, coloresUsuario, fuentes, medidas, tamanos } from '../theme';

async function leerOpciones() {
  const usuario = await obtenerUltimoUsuario();
  if (!usuario) return null;
  return { usuario, segundos: await obtenerDuracionDescanso(usuario.id) };
}

export default function Opciones() {
  const insets = useSafeAreaInsets();
  const { datos, error, reintentar } = useCarga(leerOpciones);
  const [fallo, setFallo] = useState(false);
  const duracion = useRef<DuracionDescansoRef>(null);
  const ocupado = useRef(false);

  if (datos === null) return <Redirect href="/usuarios" />;
  if (datos === undefined || error) {
    return <EstadoCarga error={error} onReintentar={reintentar} />;
  }
  const { usuario, segundos } = datos;

  const exportar = async () => {
    if (ocupado.current) return;
    ocupado.current = true;
    setFallo(false);
    try {
      duracion.current?.guardarPendiente();
      await exportarDatos(usuario.id);
    } catch {
      setFallo(true);
    } finally {
      ocupado.current = false;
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
          key={usuario.id}
          ref={duracion}
          usuario={usuario}
          inicial={segundos}
        />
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
              No se han podido exportar los datos. Inténtalo de nuevo.
            </Text>
          )}
          <Boton texto="Exportar" variante="contorno" icono="exportar" onPress={exportar} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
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
  error: { color: colores.error, fontFamily: fuentes.textoMedio, fontSize: tamanos.texto },
});
