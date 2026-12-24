import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback } from 'react';
import { Text, View } from 'react-native';

import { Boton } from '../../components/Boton';
import { EstadoCarga } from '../../components/EstadoCarga';
import { FormularioUsuario } from '../../components/FormularioUsuario';
import { crearEstilos } from '../../components/estilos';
import { useCarga } from '../../components/useCarga';
import { borrarUsuario, editarUsuario, obtenerUsuario } from '../../db';
import { sincronizarAviso } from '../../lib/descanso';
import { borrarExportaciones } from '../../lib/exportar';
import { fuentes, medidas, tamanos } from '../../theme';

export default function EditarUsuario() {
  const styles = useStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const leer = useCallback(() => obtenerUsuario(id), [id]);
  const { datos: usuario, error, reintentar } = useCarga(leer);

  if (usuario === undefined) return <EstadoCarga error={error} onReintentar={reintentar} />;
  if (usuario === null) {
    return (
      <View style={styles.vacio}>
        <StatusBar style="auto" />
        <Text style={styles.texto}>Este usuario ya no existe.</Text>
        <Boton texto="Volver" variante="contorno" onPress={() => router.back()} />
      </View>
    );
  }
  return (
    <FormularioUsuario
      titulo="Editar usuario"
      textoGuardar="Guardar cambios"
      inicial={usuario}
      onGuardar={async (datos) => {
        const resultado = await editarUsuario(id, datos);
        // El aviso programado lleva el nombre.
        if (resultado.ok) sincronizarAviso(id).catch(() => {});
        return resultado;
      }}
      onBorrar={async () => {
        await borrarUsuario(id);
        // El usuario ya está borrado: un fallo del aviso no es un fallo del borrado.
        sincronizarAviso(id).catch(() => {});
        // Tampoco lo es no poder quitar el archivo exportado de la caché.
        try {
          borrarExportaciones();
        } catch {}
      }}
    />
  );
}

const useStyles = crearEstilos((colores) => ({
  vacio: {
    flex: 1,
    justifyContent: 'center',
    padding: medidas.margen,
    gap: 16,
    backgroundColor: colores.fondo,
  },
  texto: {
    color: colores.tinta,
    fontFamily: fuentes.texto,
    fontSize: tamanos.texto,
    textAlign: 'center',
  },
}));
