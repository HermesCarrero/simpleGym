import { Barlow_400Regular } from '@expo-google-fonts/barlow/400Regular';
import { Barlow_500Medium } from '@expo-google-fonts/barlow/500Medium';
import { Barlow_600SemiBold } from '@expo-google-fonts/barlow/600SemiBold';
import { BarlowCondensed_600SemiBold } from '@expo-google-fonts/barlow-condensed/600SemiBold';
import { BarlowCondensed_700Bold } from '@expo-google-fonts/barlow-condensed/700Bold';
import { useFonts } from 'expo-font';
import { NavigationBar } from 'expo-navigation-bar';
import { DarkTheme, DefaultTheme, SplashScreen, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { Appearance } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AvisoAlarma } from '../components/AvisoAlarma';
import { useColores, useModo } from '../components/estilos';
import { obtenerTema } from '../db';
import { borrarDescarga } from '../lib/actualizar';

SplashScreen.preventAutoHideAsync();

export default function Layout() {
  const [cargadas, error] = useFonts({
    Barlow_400Regular,
    Barlow_500Medium,
    Barlow_600SemiBold,
    BarlowCondensed_600SemiBold,
    BarlowCondensed_700Bold,
  });
  const [temaListo, setTemaListo] = useState(false);
  // Si las fuentes fallan, se sigue con las del sistema.
  const lista = (cargadas || error !== null) && temaListo;
  const base = useModo() === 'dark' ? DarkTheme : DefaultTheme;
  const { fondo } = useColores();

  // El APK de una actualización anterior que haya quedado.
  useEffect(() => borrarDescarga(), []);

  // Antes de quitar la pantalla de arranque, para que no se vea el aspecto contrario.
  useEffect(() => {
    obtenerTema()
      .then((tema) => Appearance.setColorScheme(tema))
      // Si no se puede leer, se sigue en automático.
      .catch(() => {})
      .finally(() => setTemaListo(true));
  }, []);

  // El fondo de la ventana asoma al cambiar de pantalla.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(fondo).catch(() => {});
  }, [fondo]);

  useEffect(() => {
    if (lista) SplashScreen.hideAsync();
  }, [lista]);

  if (!lista) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider value={{ ...base, colors: { ...base.colors, background: fondo } }}>
        <Stack screenOptions={{ headerShown: false }} />
      </ThemeProvider>
      <AvisoAlarma />
      <StatusBar style="auto" />
      <NavigationBar style="auto" />
    </SafeAreaProvider>
  );
}
