import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colores, fuentes, medidas, tamanos } from '../theme';
import { BotonIcono } from './BotonIcono';

type Props = {
  color: string;
  titulo: string;
  subtitulo?: string;
  nombreUsuario?: string;
  onAtras?: () => void;
  onEditar?: () => void;
};

export function Cabecera({ color, titulo, subtitulo, nombreUsuario, onAtras, onEditar }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.banda, { backgroundColor: color, paddingTop: insets.top + 8 }]}>
      <StatusBar style="light" />
      {(onAtras || nombreUsuario) && (
        <View style={styles.fila}>
          {onAtras && (
            <View style={styles.atras}>
              <BotonIcono icono="atras" etiqueta="Atrás" color={colores.fondo} onPress={onAtras} />
            </View>
          )}
          {nombreUsuario && (
            <Text style={styles.usuario} numberOfLines={1}>
              {nombreUsuario}
            </Text>
          )}
        </View>
      )}
      <View style={styles.filaTitulo}>
        <Text accessibilityRole="header" style={styles.titulo}>
          {titulo}
        </Text>
        {onEditar && (
          <BotonIcono
            icono="lapiz"
            etiqueta="Cambiar nombre"
            color={colores.fondo}
            onPress={onEditar}
          />
        )}
      </View>
      {subtitulo && <Text style={styles.subtitulo}>{subtitulo}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  banda: { paddingHorizontal: medidas.margen, paddingBottom: 16 },
  fila: { flexDirection: 'row', alignItems: 'center', minHeight: medidas.zonaTactil },
  // Compensa el hueco del botón para que la flecha quede en el margen.
  atras: { marginLeft: -12, marginRight: 4 },
  usuario: {
    flex: 1,
    color: colores.fondo,
    fontFamily: fuentes.textoFuerte,
    fontSize: tamanos.texto,
  },
  filaTitulo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  titulo: {
    flex: 1,
    color: colores.fondo,
    fontFamily: fuentes.tituloFuerte,
    fontSize: tamanos.tituloCabecera,
  },
  subtitulo: { color: colores.fondo, fontFamily: fuentes.texto, fontSize: tamanos.texto },
});
