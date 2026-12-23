import { Redirect, router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Cabecera } from '../components/Cabecera';
import { EstadoCarga } from '../components/EstadoCarga';
import { Fila } from '../components/Fila';
import { useCarga } from '../components/useCarga';
import { listarEjercicios, obtenerUltimoUsuario } from '../db';
import { colores, coloresUsuario, fuentes, medidas, tamanos } from '../theme';

async function leerEjercicios() {
  const usuario = await obtenerUltimoUsuario();
  return usuario && { usuario, ejercicios: await listarEjercicios(usuario.id) };
}

export default function Ejercicios() {
  const insets = useSafeAreaInsets();
  const { datos, error, reintentar } = useCarga(leerEjercicios);

  if (datos === null) return <Redirect href="/usuarios" />;
  if (datos === undefined || error) {
    return <EstadoCarga error={error} onReintentar={reintentar} />;
  }
  const { usuario, ejercicios } = datos;

  return (
    <View style={styles.pantalla}>
      <Cabecera
        color={coloresUsuario[usuario.color]}
        titulo="Mis ejercicios"
        nombreUsuario={usuario.nombre}
        onAtras={() => router.back()}
      />
      <ScrollView
        contentContainerStyle={[styles.contenido, { paddingBottom: insets.bottom + 12 }]}
      >
        {ejercicios.length === 0 && (
          <Text style={styles.texto}>
            Todavía no hay ejercicios. Se registran al añadirlos a un entrenamiento.
          </Text>
        )}
        {ejercicios.map((ejercicio) => (
          <Fila
            key={ejercicio.id}
            titulo={ejercicio.nombre}
            onPress={() =>
              router.navigate({ pathname: '/ejercicio/[id]', params: { id: ejercicio.id } })
            }
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: medidas.margen },
  texto: { color: colores.tinta, fontFamily: fuentes.texto, fontSize: tamanos.texto },
});
