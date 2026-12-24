import { useRef, useState } from 'react';
import { Appearance, Pressable, Text, View } from 'react-native';

import { guardarTema, type Tema } from '../db';
import { fijos, fuentes, medidas, tamanos } from '../theme';
import { crearEstilos } from './estilos';
import { Icono } from './Icono';

const OPCIONES: { tema: Tema; texto: string }[] = [
  { tema: 'auto', texto: 'Automático' },
  { tema: 'light', texto: 'Claro' },
  { tema: 'dark', texto: 'Oscuro' },
];

export function Aspecto({ color, inicial }: { color: string; inicial: Tema }) {
  const styles = useStyles();
  const [elegido, setElegido] = useState(inicial);
  const [fallo, setFallo] = useState(false);
  const ocupado = useRef(false);

  const elegir = async (tema: Tema) => {
    if (ocupado.current || tema === elegido) return;
    ocupado.current = true;
    setFallo(false);
    setElegido(tema);
    Appearance.setColorScheme(tema);
    try {
      await guardarTema(tema);
    } catch {
      setElegido(elegido);
      Appearance.setColorScheme(elegido);
      setFallo(true);
    }
    ocupado.current = false;
  };

  return (
    <View style={styles.bloque}>
      <Text accessibilityRole="header" style={styles.titulo}>
        Aspecto
      </Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Aspecto" style={styles.opciones}>
        {OPCIONES.map(({ tema, texto }) => {
          const activo = tema === elegido;
          return (
            <Pressable
              key={tema}
              accessibilityRole="radio"
              accessibilityState={{ selected: activo, checked: activo }}
              onPress={() => elegir(tema)}
              style={({ pressed }) => [
                styles.opcion,
                activo && { backgroundColor: color, borderColor: color },
                pressed && styles.pulsado,
              ]}
            >
              {activo && <Icono nombre="marca" color={fijos.blanco} tamano={18} />}
              <Text style={[styles.texto, activo && styles.textoActivo]}>{texto}</Text>
            </Pressable>
          );
        })}
      </View>
      {fallo && (
        <Text accessibilityRole="alert" style={styles.error}>
          No se ha podido guardar el aspecto. Inténtalo de nuevo.
        </Text>
      )}
      <Text style={styles.nota}>
        Se aplica a todos los usuarios de este móvil. Automático sigue el ajuste de Android.
      </Text>
    </View>
  );
}

const useStyles = crearEstilos((colores) => ({
  bloque: { gap: 16 },
  titulo: {
    color: colores.tinta,
    fontFamily: fuentes.tituloFuerte,
    fontSize: tamanos.tituloSeccion,
  },
  opciones: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  // flexGrow y no flex: "Automático" necesita más ancho que las otras dos.
  opcion: {
    flexGrow: 1,
    minHeight: medidas.zonaTactil,
    flexDirection: 'row',
    gap: 4,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    borderRadius: medidas.radio,
    borderWidth: 1.5,
    borderColor: colores.bordeCampo,
  },
  pulsado: { opacity: 0.7 },
  texto: { color: colores.tinta, fontFamily: fuentes.textoFuerte, fontSize: tamanos.rapido },
  textoActivo: { color: fijos.blanco },
  nota: { color: colores.textoSuave, fontFamily: fuentes.texto, fontSize: tamanos.nota },
  error: { color: colores.error, fontFamily: fuentes.textoMedio, fontSize: tamanos.texto },
}));
