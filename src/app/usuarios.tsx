import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Boton } from '../components/Boton';
import { EstadoCarga } from '../components/EstadoCarga';
import { ImportarDatos } from '../components/ImportarDatos';
import { TarjetaUsuario } from '../components/TarjetaUsuario';
import { crearEstilos } from '../components/estilos';
import { useCarga } from '../components/useCarga';
import { elegirUsuario, listarUsuarios } from '../db';
import { fuentes, medidas, tamanos } from '../theme';

export default function Usuarios() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { datos: usuarios, error, reintentar } = useCarga(listarUsuarios);
  const [fallo, setFallo] = useState(false);
  const eligiendo = useRef(false);

  const elegir = async (id: string) => {
    if (eligiendo.current) return;
    eligiendo.current = true;
    setFallo(false);
    try {
      await elegirUsuario(id);
      // La lista puede estar encima del menú o de un entrenamiento: se vacía la pila para no duplicar el menú.
      if (router.canDismiss()) router.dismissAll();
      router.replace('/menu');
    } catch {
      eligiendo.current = false;
      setFallo(true);
    }
  };

  return (
    <View style={[styles.pantalla, { paddingTop: insets.top }]}>
      <StatusBar style="auto" />
      <Text accessibilityRole="header" style={styles.titulo}>
        ¿Quién entrena?
      </Text>
      {usuarios === undefined || error ? (
        <EstadoCarga error={error} onReintentar={reintentar} />
      ) : (
        <ScrollView contentContainerStyle={styles.lista}>
          {usuarios.length === 0 && (
            <Text style={styles.texto}>
              Todavía no hay usuarios. Añade el primero para empezar a entrenar.
            </Text>
          )}
          {usuarios.map((usuario) => (
            <TarjetaUsuario
              key={usuario.id}
              usuario={usuario}
              onElegir={() => elegir(usuario.id)}
              onEditar={() =>
                router.navigate({ pathname: '/usuario/[id]', params: { id: usuario.id } })
              }
            />
          ))}
        </ScrollView>
      )}
      <View style={[styles.pie, { paddingBottom: insets.bottom + 12 }]}>
        {fallo && (
          <Text accessibilityRole="alert" style={styles.error}>
            No se ha podido elegir el usuario. Inténtalo de nuevo.
          </Text>
        )}
        <Boton
          texto="Añadir usuario"
          icono="mas"
          onPress={() => router.navigate('/usuario/nuevo')}
        />
        <ImportarDatos texto="Importar datos de un archivo" onImportado={reintentar} />
      </View>
    </View>
  );
}

const useStyles = crearEstilos((colores) => ({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  titulo: {
    paddingHorizontal: medidas.margen,
    paddingVertical: 16,
    color: colores.tinta,
    fontFamily: fuentes.tituloFuerte,
    fontSize: tamanos.tituloPantalla,
  },
  lista: { paddingHorizontal: 16, paddingBottom: 12, gap: 12 },
  pie: { paddingHorizontal: medidas.margen, paddingTop: 8, gap: 8 },
  texto: { color: colores.tinta, fontFamily: fuentes.texto, fontSize: tamanos.texto },
  error: { color: colores.error, fontFamily: fuentes.textoMedio, fontSize: tamanos.texto },
}));
