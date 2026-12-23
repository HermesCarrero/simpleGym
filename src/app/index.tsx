// Pantalla provisional: se sustituye en SG-02.
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Boton } from '../components/Boton';
import { Cabecera } from '../components/Cabecera';
import { DialogoConfirmacion } from '../components/DialogoConfirmacion';
import { registrarApertura } from '../db';
import { colores, coloresUsuario, fuentes, medidas, tamanos } from '../theme';

// Una sola apertura por arranque, aunque la pantalla se vuelva a montar.
let apertura: Promise<number> | undefined;

export default function Inicio() {
  const [veces, setVeces] = useState<number>();
  const [error, setError] = useState(false);
  const [dialogo, setDialogo] = useState(false);

  const cargar = useCallback(() => {
    apertura ??= registrarApertura();
    apertura.then(setVeces, () => {
      apertura = undefined;
      setError(true);
    });
  }, []);

  useEffect(cargar, [cargar]);

  const reintentar = () => {
    setError(false);
    cargar();
  };

  return (
    <View style={styles.pantalla}>
      <Cabecera color={coloresUsuario.azul} titulo="simpleGym" />
      <View style={styles.contenido}>
        {error ? (
          <>
            <Text accessibilityRole="alert" style={styles.texto}>
              No se han podido leer los datos.
            </Text>
            <Boton texto="Reintentar" variante="contorno" onPress={reintentar} />
          </>
        ) : veces === undefined ? (
          <ActivityIndicator color={colores.tinta} accessibilityLabel="Cargando" />
        ) : (
          <Text style={styles.texto}>
            Has abierto la app {veces} {veces === 1 ? 'vez' : 'veces'}
          </Text>
        )}
        <Boton texto="Ver diálogo de ejemplo" onPress={() => setDialogo(true)} />
      </View>
      <DialogoConfirmacion
        visible={dialogo}
        titulo="¿Confirmar?"
        textoConfirmar="Confirmar"
        onConfirmar={() => setDialogo(false)}
        onCancelar={() => setDialogo(false)}
      >
        <Text style={styles.texto}>Este es un diálogo de ejemplo.</Text>
      </DialogoConfirmacion>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: medidas.margen, gap: 16 },
  texto: { color: colores.tinta, fontFamily: fuentes.texto, fontSize: tamanos.texto },
});
