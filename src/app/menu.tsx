// Menú provisional: se completa en SG-03.
import { Redirect, router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Boton } from '../components/Boton';
import { Cabecera } from '../components/Cabecera';
import { EstadoCarga } from '../components/EstadoCarga';
import { useCarga } from '../components/useCarga';
import { obtenerUltimoUsuario } from '../db';
import { colores, coloresUsuario, medidas } from '../theme';

export default function Menu() {
  const { datos: usuario, error, reintentar } = useCarga(obtenerUltimoUsuario);
  if (usuario === undefined) return <EstadoCarga error={error} onReintentar={reintentar} />;
  if (usuario === null) return <Redirect href="/usuarios" />;
  return (
    <View style={styles.pantalla}>
      <Cabecera color={coloresUsuario[usuario.color]} titulo={usuario.nombre} />
      <View style={styles.contenido}>
        <Boton texto="Cambiar de usuario" onPress={() => router.replace('/usuarios')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: medidas.margen },
});
