import { Redirect, router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Cabecera } from '../components/Cabecera';
import { DuracionDescanso } from '../components/DuracionDescanso';
import { EstadoCarga } from '../components/EstadoCarga';
import { useCarga } from '../components/useCarga';
import { obtenerDuracionDescanso, obtenerUltimoUsuario } from '../db';
import { colores, coloresUsuario, medidas } from '../theme';

async function leerOpciones() {
  const usuario = await obtenerUltimoUsuario();
  if (!usuario) return null;
  return { usuario, segundos: await obtenerDuracionDescanso(usuario.id) };
}

export default function Opciones() {
  const insets = useSafeAreaInsets();
  const { datos, error, reintentar } = useCarga(leerOpciones);

  if (datos === null) return <Redirect href="/usuarios" />;
  if (datos === undefined || error) {
    return <EstadoCarga error={error} onReintentar={reintentar} />;
  }
  const { usuario, segundos } = datos;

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
        <DuracionDescanso key={usuario.id} usuario={usuario} inicial={segundos} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: medidas.margen },
});
