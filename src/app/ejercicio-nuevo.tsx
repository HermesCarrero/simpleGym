import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Boton } from '../components/Boton';
import { Cabecera } from '../components/Cabecera';
import { EstadoCarga } from '../components/EstadoCarga';
import { useCarga } from '../components/useCarga';
import { anadirEjercicio, obtenerUsuario } from '../db';
import { colores, coloresUsuario, fuentes, medidas, tamanos } from '../theme';

const erroresNombre = {
  vacio: 'Escribe un nombre',
  yaEsta: 'Ese ejercicio ya está en el entrenamiento',
};

export default function EjercicioNuevo() {
  const { usuarioId } = useLocalSearchParams<{ usuarioId: string }>();
  const insets = useSafeAreaInsets();
  const leer = useCallback(() => obtenerUsuario(usuarioId), [usuarioId]);
  const { datos: usuario, error, reintentar } = useCarga(leer);
  const [nombre, setNombre] = useState('');
  const [errorNombre, setErrorNombre] = useState<string>();
  const [fallo, setFallo] = useState(false);
  const ocupado = useRef(false);

  if (usuario === null) return <Redirect href="/usuarios" />;
  if (usuario === undefined || error) {
    return <EstadoCarga error={error} onReintentar={reintentar} />;
  }

  const anadir = async () => {
    if (ocupado.current) return;
    ocupado.current = true;
    setFallo(false);
    try {
      const resultado = await anadirEjercicio(usuario.id, nombre);
      if (resultado.ok) {
        router.back();
        return;
      }
      setErrorNombre(erroresNombre[resultado.error]);
    } catch {
      setFallo(true);
    }
    ocupado.current = false;
  };

  return (
    <View style={styles.pantalla}>
      <Cabecera
        color={coloresUsuario[usuario.color]}
        titulo="Añadir ejercicio"
        nombreUsuario={usuario.nombre}
        onAtras={() => router.back()}
      />
      <KeyboardAvoidingView behavior="padding" style={styles.pantalla}>
        <ScrollView
          contentContainerStyle={[styles.contenido, { paddingBottom: insets.bottom + 12 }]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.grupo}>
            <Text style={styles.rotulo}>Nombre del ejercicio</Text>
            <TextInput
              accessibilityLabel="Nombre del ejercicio"
              value={nombre}
              onChangeText={(texto) => {
                setNombre(texto);
                setErrorNombre(undefined);
              }}
              maxLength={40}
              autoFocus
              returnKeyType="done"
              // El teclado se queda abierto para corregir si hay error.
              submitBehavior="submit"
              onSubmitEditing={anadir}
              style={styles.campo}
            />
            {errorNombre && (
              <Text accessibilityRole="alert" style={styles.error}>
                {errorNombre}
              </Text>
            )}
          </View>
          {fallo && (
            <Text accessibilityRole="alert" style={styles.error}>
              No se ha podido añadir el ejercicio. Inténtalo de nuevo.
            </Text>
          )}
          <Boton texto="Añadir" onPress={anadir} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: medidas.margen, gap: 16 },
  grupo: { gap: 8 },
  rotulo: { color: colores.tinta, fontFamily: fuentes.textoFuerte, fontSize: tamanos.texto },
  campo: {
    height: 56,
    borderWidth: 2,
    borderColor: colores.tinta,
    borderRadius: medidas.radio,
    paddingHorizontal: 12,
    color: colores.tinta,
    fontFamily: fuentes.texto,
    fontSize: tamanos.campo,
  },
  error: { color: colores.error, fontFamily: fuentes.textoMedio, fontSize: tamanos.texto },
});
