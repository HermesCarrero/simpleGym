import { Pressable, ScrollView, Text } from 'react-native';

import type { Descanso, Usuario } from '../db';
import { coloresUsuario, fijos, fuentes, medidas, tamanos } from '../theme';
import { BotonIcono } from './BotonIcono';
import { Cuenta } from './Cuenta';
import { crearEstilos } from './estilos';

type Props = {
  usuarios: Usuario[];
  activoId: string;
  descansos: Record<string, Descanso>;
  onElegir: (id: string) => void;
  onOtro: () => void;
};

export function PestanasUsuarios({ usuarios, activoId, descansos, onElegir, onOtro }: Props) {
  const styles = useStyles();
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
        const descanso = descansos[usuario.id];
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
            {descanso && (
              <Cuenta
                key={descanso.fin}
                fin={descanso.fin}
                style={[styles.cuenta, activa && styles.nombreActivo]}
              />
            )}
          </Pressable>
        );
      })}
      <BotonIcono
        icono="mas"
        etiqueta="Elegir otro usuario"
        color={fijos.blanco}
        onPress={onOtro}
      />
    </ScrollView>
  );
}

const useStyles = crearEstilos((colores) => ({
  fila: { paddingHorizontal: medidas.margen, gap: medidas.separacionPestanas },
  pestana: {
    height: medidas.zonaTactil,
    minWidth: medidas.zonaTactil,
    paddingHorizontal: 16,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopLeftRadius: medidas.radio,
    borderTopRightRadius: medidas.radio,
  },
  activa: { backgroundColor: colores.fondo },
  inactiva: { borderWidth: 1.5, borderColor: fijos.blanco },
  pulsado: { opacity: 0.7 },
  nombre: { color: fijos.blanco, fontFamily: fuentes.textoFuerte, fontSize: tamanos.pestana },
  cuenta: { color: fijos.blanco, fontFamily: fuentes.titulo, fontSize: tamanos.cuentaPestana },
  nombreActivo: { color: colores.tinta },
}));
