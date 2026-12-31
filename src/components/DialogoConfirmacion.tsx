import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fuentes, medidas, tamanos } from '../theme';
import { Boton } from './Boton';
import { crearEstilos } from './estilos';

type Props = {
  visible: boolean;
  titulo: string;
  /** Sin texto no hay botón. */
  textoConfirmar?: string;
  /** null: sin botón. */
  textoCancelar?: string | null;
  onConfirmar: () => void;
  onCancelar: () => void;
  children?: ReactNode;
};

export function DialogoConfirmacion({
  visible,
  titulo,
  textoConfirmar,
  textoCancelar = 'Cancelar',
  onConfirmar,
  onCancelar,
  children,
}: Props) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onCancelar}
    >
      <KeyboardAvoidingView
        behavior="padding"
        style={[styles.velo, { paddingTop: insets.top }]}
      >
        <View
          accessibilityViewIsModal
          style={[styles.panel, { paddingBottom: insets.bottom + medidas.margen }]}
        >
          <Text accessibilityRole="header" style={styles.titulo}>
            {titulo}
          </Text>
          {children && (
            <ScrollView style={styles.cuerpo} contentContainerStyle={styles.contenidoCuerpo}>
              {children}
            </ScrollView>
          )}
          {textoConfirmar && <Boton texto={textoConfirmar} onPress={onConfirmar} />}
          {textoCancelar && <Boton texto={textoCancelar} variante="texto" onPress={onCancelar} />}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const useStyles = crearEstilos((colores) => ({
  velo: { flex: 1, justifyContent: 'flex-end', backgroundColor: colores.velo },
  panel: {
    maxHeight: '100%',
    backgroundColor: colores.fondo,
    borderTopLeftRadius: medidas.radioDialogo,
    borderTopRightRadius: medidas.radioDialogo,
    padding: medidas.margen,
    gap: 12,
  },
  // Solo el contenido se encoge: título y botones quedan a la vista.
  cuerpo: { flexGrow: 0, flexShrink: 1 },
  contenidoCuerpo: { gap: 12 },
  titulo: {
    color: colores.tinta,
    fontFamily: fuentes.tituloFuerte,
    fontSize: tamanos.tituloDialogo,
  },
}));
