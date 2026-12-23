import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Usuario } from '../db';
import { colores, coloresUsuario, fuentes, medidas, tamanos } from '../theme';
import { BotonIcono } from './BotonIcono';
import { Disco } from './Disco';

type Props = {
  usuario: Usuario;
  onElegir: () => void;
  onEditar: () => void;
};

export function TarjetaUsuario({ usuario, onElegir, onEditar }: Props) {
  return (
    <View style={[styles.tarjeta, { backgroundColor: coloresUsuario[usuario.color] }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={usuario.nombre}
        onPress={onElegir}
        style={({ pressed }) => [styles.elegir, pressed && styles.pulsado]}
      >
        <View style={styles.disco}>
          <Disco tamano={170} />
        </View>
        <Text style={styles.nombre} numberOfLines={1}>
          {usuario.nombre}
        </Text>
      </Pressable>
      <View style={styles.lapiz}>
        <BotonIcono
          icono="lapiz"
          etiqueta={`Editar a ${usuario.nombre}`}
          color={colores.fondo}
          onPress={onEditar}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: { height: 116, borderRadius: medidas.radioTarjeta, overflow: 'hidden' },
  elegir: { flex: 1, justifyContent: 'center' },
  pulsado: { opacity: 0.7 },
  disco: { position: 'absolute', right: -22, top: -27 },
  nombre: {
    marginLeft: medidas.margen,
    marginRight: 80,
    color: colores.fondo,
    fontFamily: fuentes.tituloFuerte,
    fontSize: tamanos.nombreTarjeta,
  },
  lapiz: {
    position: 'absolute',
    right: 16,
    top: (116 - medidas.zonaTactil) / 2,
    borderRadius: medidas.zonaTactil / 2,
    backgroundColor: colores.tinta,
  },
});
