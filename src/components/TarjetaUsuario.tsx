import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { UsuarioConUltimo } from '../db';
import { colores, coloresUsuario, fuentes, medidas, tamanos } from '../theme';
import { Avatar } from './Avatar';
import { BotonIcono } from './BotonIcono';
import { Disco } from './Disco';
import { fecha } from './fecha';

type Props = {
  usuario: UsuarioConUltimo;
  onElegir: () => void;
  onEditar: () => void;
};

export function TarjetaUsuario({ usuario, onElegir, onEditar }: Props) {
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
          style={[styles.nombre, usuario.avatar && styles.juntoAvatar]}
          numberOfLines={1}
          adjustsFontSizeToFit={usuario.avatar !== null}
          minimumFontScale={0.6}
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
    marginRight: 80,
    color: colores.fondo,
    fontFamily: fuentes.tituloFuerte,
    fontSize: tamanos.nombreTarjeta,
  },
  ultimo: {
    marginLeft: medidas.margen,
    marginRight: 80,
    color: colores.fondo,
    fontFamily: fuentes.texto,
    fontSize: tamanos.texto,
  },
  avatar: { position: 'absolute', left: 12, bottom: 0 },
  juntoAvatar: { marginLeft: 12 + medidas.avatarTarjeta + 8 },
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
