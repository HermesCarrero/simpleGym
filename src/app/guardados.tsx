import { Redirect, router } from 'expo-router';
import { FlatList, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Cabecera } from '../components/Cabecera';
import { EstadoCarga } from '../components/EstadoCarga';
import { FilaGuardado } from '../components/FilaGuardado';
import { crearEstilos } from '../components/estilos';
import { useCarga } from '../components/useCarga';
import { listarGuardados, obtenerUltimoUsuario } from '../db';
import { coloresUsuario, fuentes, medidas, tamanos } from '../theme';

async function leerGuardados() {
  const usuario = await obtenerUltimoUsuario();
  return usuario && { usuario, guardados: await listarGuardados(usuario.id) };
}

export default function Guardados() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { datos, error, reintentar } = useCarga(leerGuardados);

  if (datos === null) return <Redirect href="/usuarios" />;
  if (datos === undefined || error) {
    return <EstadoCarga error={error} onReintentar={reintentar} />;
  }
  const { usuario, guardados } = datos;

  return (
    <View style={styles.pantalla}>
      <Cabecera
        color={coloresUsuario[usuario.color]}
        titulo="Entrenamientos"
        nombreUsuario={usuario.nombre}
        onAtras={() => router.back()}
      />
      <FlatList
        data={guardados}
        keyExtractor={(guardado) => guardado.id}
        contentContainerStyle={[styles.contenido, { paddingBottom: insets.bottom + 12 }]}
        ListEmptyComponent={
          <Text style={styles.texto}>Todavía no hay entrenamientos guardados.</Text>
        }
        renderItem={({ item }) => (
          <FilaGuardado
            entrenamiento={item}
            onPress={() =>
              router.navigate({ pathname: '/guardado/[id]', params: { id: item.id } })
            }
          />
        )}
      />
    </View>
  );
}

const useStyles = crearEstilos((colores) => ({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: medidas.margen },
  texto: { color: colores.tinta, fontFamily: fuentes.texto, fontSize: tamanos.texto },
}));
