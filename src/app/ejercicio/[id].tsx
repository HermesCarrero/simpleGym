import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef, useState } from 'react';
import { KeyboardAvoidingView, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Boton } from '../../components/Boton';
import { Cabecera } from '../../components/Cabecera';
import { DialogoConfirmacion } from '../../components/DialogoConfirmacion';
import { EstadoCarga } from '../../components/EstadoCarga';
import { crearEstilos } from '../../components/estilos';
import { fecha } from '../../components/fecha';
import { textoSeries } from '../../components/numeros';
import { useCarga } from '../../components/useCarga';
import {
  borrarEjercicio,
  cambiarNombreEjercicio,
  listarMarcas,
  obtenerEjercicio,
  obtenerUltimoUsuario,
} from '../../db';
import { coloresUsuario, fuentes, medidas, tamanos } from '../../theme';

const erroresNombre = {
  vacio: 'Escribe un nombre',
  repetido: 'Ya tienes otro ejercicio con ese nombre',
};

export default function FichaEjercicio() {
  const styles = useStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const leer = useCallback(async () => {
    const usuario = await obtenerUltimoUsuario();
    if (!usuario) return null;
    const [ejercicio, marcas] = await Promise.all([
      obtenerEjercicio(usuario.id, id),
      listarMarcas(usuario.id, id),
    ]);
    return { usuario, ejercicio, marcas };
  }, [id]);
  const { datos, error, reintentar } = useCarga(leer);
  // Sin definir: no se está editando.
  const [nombre, setNombre] = useState<string>();
  const [errorNombre, setErrorNombre] = useState<string>();
  const [confirmando, setConfirmando] = useState(false);
  const [falloBorrar, setFalloBorrar] = useState(false);
  const ocupado = useRef(false);

  if (datos === null) return <Redirect href="/usuarios" />;
  if (datos === undefined || error) {
    return <EstadoCarga error={error} onReintentar={reintentar} />;
  }
  const { usuario, ejercicio, marcas } = datos;
  if (ejercicio === null) {
    return (
      <View style={styles.vacio}>
        <StatusBar style="auto" />
        <Text style={[styles.texto, styles.centrado]}>Este ejercicio ya no existe.</Text>
        <Boton texto="Volver" variante="contorno" onPress={() => router.back()} />
      </View>
    );
  }

  const cerrar = () => {
    setNombre(undefined);
    setErrorNombre(undefined);
  };

  const guardar = async () => {
    if (ocupado.current || nombre === undefined) return;
    if (nombre === ejercicio.nombre) return cerrar();
    ocupado.current = true;
    setErrorNombre(undefined);
    try {
      const resultado = await cambiarNombreEjercicio(usuario.id, ejercicio.id, nombre);
      if (resultado.ok) {
        cerrar();
        reintentar();
      } else {
        setErrorNombre(erroresNombre[resultado.error]);
      }
    } catch {
      setErrorNombre('No se ha podido cambiar el nombre. Inténtalo de nuevo.');
    }
    ocupado.current = false;
  };

  const borrar = async () => {
    setConfirmando(false);
    if (ocupado.current) return;
    ocupado.current = true;
    setFalloBorrar(false);
    try {
      await borrarEjercicio(usuario.id, ejercicio.id);
      router.back();
    } catch {
      setFalloBorrar(true);
      ocupado.current = false;
    }
  };

  return (
    <View style={styles.pantalla}>
      <Cabecera
        color={coloresUsuario[usuario.color]}
        titulo={ejercicio.nombre}
        nombreUsuario={usuario.nombre}
        onAtras={() => router.back()}
        onEditar={nombre === undefined ? () => setNombre(ejercicio.nombre) : undefined}
      />
      <KeyboardAvoidingView behavior="padding" style={styles.pantalla}>
        <ScrollView
          contentContainerStyle={[styles.contenido, { paddingBottom: insets.bottom + 12 }]}
          keyboardShouldPersistTaps="handled"
        >
          {nombre === undefined ? (
            ejercicio.enUso ? (
              marcas.length === 0 ? (
                <Text style={styles.texto}>
                  Aquí verás sus marcas cuando guardes un entrenamiento.
                </Text>
              ) : (
                marcas.map((marca) => (
                  <View key={marca.id}>
                    <Text style={styles.rotulo}>{fecha(marca.inicio)}</Text>
                    <Text style={styles.texto}>{textoSeries(marca.series)}</Text>
                  </View>
                ))
              )
            ) : (
              <>
                <Text style={styles.texto}>No está en ningún entrenamiento.</Text>
                {falloBorrar && (
                  <Text accessibilityRole="alert" style={styles.error}>
                    No se ha podido borrar. Inténtalo de nuevo.
                  </Text>
                )}
                <Boton
                  texto="Borrar ejercicio"
                  variante="contorno"
                  icono="papelera"
                  onPress={() => setConfirmando(true)}
                />
              </>
            )
          ) : (
            <>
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
                  onSubmitEditing={guardar}
                  style={styles.campo}
                />
                {errorNombre && (
                  <Text accessibilityRole="alert" style={styles.error}>
                    {errorNombre}
                  </Text>
                )}
              </View>
              <Boton texto="Guardar nombre" onPress={guardar} />
              <Boton texto="Cancelar" variante="contorno" onPress={cerrar} />
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
      <DialogoConfirmacion
        visible={confirmando}
        titulo={`¿Borrar ${ejercicio.nombre}?`}
        textoConfirmar="Borrar ejercicio"
        onConfirmar={borrar}
        onCancelar={() => setConfirmando(false)}
      >
        <Text style={styles.texto}>Dejará de aparecer en tu lista. No se puede deshacer.</Text>
      </DialogoConfirmacion>
    </View>
  );
}

const useStyles = crearEstilos((colores) => ({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: medidas.margen, gap: 16 },
  vacio: {
    flex: 1,
    justifyContent: 'center',
    padding: medidas.margen,
    gap: 16,
    backgroundColor: colores.fondo,
  },
  texto: { color: colores.tinta, fontFamily: fuentes.texto, fontSize: tamanos.texto },
  centrado: { textAlign: 'center' },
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
}));
