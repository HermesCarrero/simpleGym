import { Redirect, router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { obtenerUltimoUsuario } from '../db';
import { colores, coloresUsuario, fuentes, medidas, tamanos } from '../theme';
import { Cabecera } from './Cabecera';
import { EstadoCarga } from './EstadoCarga';
import { useCarga } from './useCarga';

/** Pantalla pendiente de su issue. */
export function PantallaProvisional({ titulo, texto }: { titulo: string; texto: string }) {
  const { datos: usuario, error, reintentar } = useCarga(obtenerUltimoUsuario);
  if (usuario === null) return <Redirect href="/usuarios" />;
  if (usuario === undefined || error) {
    return <EstadoCarga error={error} onReintentar={reintentar} />;
  }
  return (
    <View style={styles.pantalla}>
      <Cabecera
        color={coloresUsuario[usuario.color]}
        titulo={titulo}
        nombreUsuario={usuario.nombre}
        onAtras={() => router.back()}
      />
      <Text style={styles.texto}>{texto}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  texto: {
    padding: medidas.margen,
    color: colores.tinta,
    fontFamily: fuentes.texto,
    fontSize: tamanos.texto,
  },
});
