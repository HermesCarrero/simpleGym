import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import type { UsuarioConUltimo } from '../db';
import { colores, coloresUsuario, fuentes, medidas, tamanos } from '../theme';
import { Avatar } from './Avatar';
import { BotonIcono } from './BotonIcono';
import { Disco } from './Disco';
import { fecha } from './fecha';
import { tamanoNombre } from './tamanoNombre';

type Props = {
  usuario: UsuarioConUltimo;
  onElegir: () => void;
  onEditar: () => void;
};

const MARGEN_LISTA = 16; // el de la pantalla Usuarios
const HUECO_LAPIZ = 80;
const JUNTO_AVATAR = 12 + medidas.avatarTarjeta + 8;

export function TarjetaUsuario({ usuario, onElegir, onEditar }: Props) {
  const { width, fontScale } = useWindowDimensions();
  // Lo que queda entre el avatar y el lápiz.
  const ancho = width - 2 * MARGEN_LISTA - JUNTO_AVATAR - HUECO_LAPIZ;
  const fontSize = tamanoNombre(usuario.nombre, ancho / fontScale, {
    maximo: tamanos.nombreTarjeta,
    minimo: tamanos.nombreTarjetaMinimo,
  });
  const ultimo =
    usuario.ultimoGuardado && `Último: ${fecha(usuario.ultimoGuardado).toLowerCase()}`;
  return (
    <View style={[styles.tarjeta, { backgroundColor: coloresUsuario[usuario.color] }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={ultimo ? `${usuario.nombre}, ${ultimo}` : usuario.nombre}
        onPress={onElegir}
        style={({ pressed }) => [styles.elegir, pressed && styles.pulsado]}
      >
        <View style={styles.disco}>
          <Disco tamano={170} />
        </View>
        {usuario.avatar && (
          <View style={styles.avatar}>
            <Avatar avatar={usuario.avatar} tamano={medidas.avatarTarjeta} />
          </View>
        )}
        <Text
          style={[styles.nombre, usuario.avatar && [styles.juntoAvatar, { fontSize }]]}
          numberOfLines={1}
        >
          {usuario.nombre}
        </Text>
        {ultimo && (
          <Text style={[styles.ultimo, usuario.avatar && styles.juntoAvatar]}>{ultimo}</Text>
        )}
      </Pressable>
      <View style={styles.zonaLapiz}>
        <View style={styles.lapiz}>
          <BotonIcono
            icono="lapiz"
            etiqueta={`Editar a ${usuario.nombre}`}
            color={colores.fondo}
            onPress={onEditar}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    minHeight: medidas.tarjetaUsuario,
    borderRadius: medidas.radioTarjeta,
    overflow: 'hidden',
  },
  // flexGrow y no flex: la tarjeta crece con la letra grande.
  elegir: { flexGrow: 1, justifyContent: 'center', paddingVertical: 8 },
  pulsado: { opacity: 0.7 },
  disco: { position: 'absolute', right: -22, top: -27 },
  nombre: {
    marginLeft: medidas.margen,
    marginRight: HUECO_LAPIZ,
    color: colores.fondo,
    fontFamily: fuentes.tituloFuerte,
    fontSize: tamanos.nombreTarjeta,
  },
  ultimo: {
    marginLeft: medidas.margen,
    marginRight: HUECO_LAPIZ,
    color: colores.fondo,
    fontFamily: fuentes.texto,
    fontSize: tamanos.texto,
  },
  avatar: { position: 'absolute', left: 12, bottom: 0 },
  juntoAvatar: { marginLeft: JUNTO_AVATAR },
  zonaLapiz: {
    position: 'absolute',
    pointerEvents: 'box-none',
    right: 16,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  lapiz: {
    borderRadius: medidas.zonaTactil / 2,
    backgroundColor: colores.tinta,
  },
});
