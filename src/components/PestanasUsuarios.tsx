import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import type { Usuario } from '../db';
import { colores, coloresUsuario, fuentes, medidas, tamanos } from '../theme';
import { BotonIcono } from './BotonIcono';

type Props = {
  usuarios: Usuario[];
  activoId: string;
  onElegir: (id: string) => void;
  onOtro: () => void;
};

export function PestanasUsuarios({ usuarios, activoId, onElegir, onOtro }: Props) {
  return (
    <ScrollView
      horizontal
      accessibilityRole="tablist"
      showsHorizontalScrollIndicator={false}
      // Con el teclado abierto, el primer toque ya cambia de usuario.
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.fila}
    >
      {usuarios.map((usuario) => {
        const activa = usuario.id === activoId;
        return (
          <Pressable
            key={usuario.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: activa }}
            onPress={() => onElegir(usuario.id)}
            style={({ pressed }) => [
              styles.pestana,
              activa
                ? styles.activa
                : [styles.inactiva, { backgroundColor: coloresUsuario[usuario.color] }],
              pressed && styles.pulsado,
            ]}
          >
            <Text style={[styles.nombre, activa && styles.nombreActivo]} numberOfLines={1}>
              {usuario.nombre}
            </Text>
          </Pressable>
        );
      })}
      <BotonIcono
        icono="mas"
        etiqueta="Elegir otro usuario"
        color={colores.fondo}
        onPress={onOtro}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fila: { paddingHorizontal: medidas.margen, gap: medidas.separacionPestanas },
  pestana: {
    height: medidas.zonaTactil,
    minWidth: medidas.zonaTactil,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopLeftRadius: medidas.radio,
    borderTopRightRadius: medidas.radio,
  },
  activa: { backgroundColor: colores.fondo },
  inactiva: { borderWidth: 1.5, borderColor: colores.fondo },
  pulsado: { opacity: 0.7 },
  nombre: { color: colores.fondo, fontFamily: fuentes.textoFuerte, fontSize: tamanos.pestana },
  nombreActivo: { color: colores.tinta },
});
