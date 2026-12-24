<p align="center">
  <img src="assets/readme/portada.png" alt="simpleGym. Apunta tus series, descansa y sigue. Gratis, sin cuentas y sin conexión." width="100%">
</p>

<p align="center">
  <b>El cuaderno del gimnasio, en tu móvil.</b><br>
  Qué ejercicios haces, con cuántas repeticiones y con cuánto peso. Nada más.
</p>

<p align="center">
  <a href="https://github.com/HermesCarrero/simpleGym/releases/latest/download/simpleGym.apk"><img src="assets/readme/boton.png" alt="Descargar para Android" width="300"></a>
</p>

## Así de simple

| 1. Añade un ejercicio | 2. Apunta tus series | 3. Descansa | 4. Guarda |
|:---:|:---:|:---:|:---:|
| Escribe su nombre. La próxima vez, la app te lo sugiere. | Repeticiones y peso. Ves lo que hiciste la última vez. | Toca el reloj y te avisa cuando toca seguir. | Queda en tu historial, con su fecha. |

Un ejercicio se apunta así:

| Press banca | Repeticiones | Peso (kg) |
|:---:|:---:|:---:|
| Serie 1 | 10 | 60 |
| Serie 2 | 8 | 65 |
| Serie 3 | 6 | 70 |

## Gratis

No se paga por descargarla ni por usarla. No hay anuncios, suscripciones ni funciones de pago.

Tampoco hay que registrarse: la abres, pones tu nombre y empiezas.

## Qué puedes hacer

| | |
|---|---|
| ⏱️ **Descansar sin mirar el reloj** | La alarma suena y vibra aunque el móvil esté bloqueado. |
| 📈 **Ver tus marcas** | Todas las series que has hecho de cada ejercicio, por fecha. |
| 👥 **Compartir el móvil** | Cada persona tiene sus entrenamientos y su descanso. Podéis entrenar a la vez. |
| 📄 **Enseñar un entrenamiento** | Conviértelo en PDF y envíalo por WhatsApp o correo. |
| 💾 **Llevarte tus datos** | Expórtalos a un archivo e impórtalos en otro móvil. |
| 🌙 **Entrenar de noche** | Modo claro, oscuro o automático. |

## Elige tu personaje

<p align="center">
  <img src="assets/avatares/caballero.png" alt="Caballero" width="11%">
  <img src="assets/avatares/mago.png" alt="Mago" width="11%">
  <img src="assets/avatares/dragon.png" alt="Dragón" width="11%">
  <img src="assets/avatares/princesa.png" alt="Princesa" width="11%">
  <img src="assets/avatares/vikingo.png" alt="Vikingo" width="11%">
  <img src="assets/avatares/elfa.png" alt="Elfa" width="11%">
  <img src="assets/avatares/orco.png" alt="Orco" width="11%">
  <img src="assets/avatares/esqueleto.png" alt="Esqueleto" width="11%">
</p>

## Tus datos son tuyos

Todo se guarda en tu móvil y funciona sin conexión. No hay cuentas ni servidores.

> [!IMPORTANT]
> Si desinstalas la app o pierdes el móvil, solo podrás recuperar lo que hayas exportado antes. Haz una copia de vez en cuando desde **Opciones → Exportar datos**.

## Instalarla

Necesitas un móvil con Android 7 o posterior y procesador de 64 bits (arm64), como casi todos los actuales. No hay versión para iPhone.

1. Pulsa el [botón de descarga](https://github.com/HermesCarrero/simpleGym/releases/latest/download/simpleGym.apk) desde el móvil.
2. Abre el archivo `simpleGym.apk`.
3. Android te pedirá permiso para instalar apps desde el navegador, porque esta no viene de Google Play. Acéptalo y pulsa **Instalar**.
4. Permite las notificaciones: hacen falta para la alarma del descanso.

### ¿Android te pide analizar la aplicación?

Es normal y no significa que haya encontrado nada malo. Al instalarla puede salir un aviso de **Google Play Protect**, el sistema de seguridad de Android:

1. Pulsa **Analizar aplicación**. Si no ves el botón, abre antes **Más detalles**.
2. Espera unos segundos a que termine. Necesitas conexión a internet.
3. Cuando diga que se puede instalar, pulsa **Instalar**.

Los textos pueden cambiar un poco según el móvil.

**¿Por qué ocurre?** Play Protect ya conoce las aplicaciones de Google Play. simpleGym se descarga desde aquí y es nueva, así que Google todavía no la ha visto lo suficiente y propone revisarla antes de instalarla. Les pasa a muchas aplicaciones que se instalan fuera de la tienda, y puede repetirse con cada versión nueva.

> [!TIP]
> Descarga simpleGym solo desde esta página. Si el análisis dijera que la aplicación es dañina, no la instales y [avísanos](https://github.com/HermesCarrero/simpleGym/issues).

<details>
<summary><b>Para desarrolladores</b></summary>

<br>

Hecha con Expo, React Native, TypeScript y SQLite. Para compilarla hacen falta Node.js, Java 17 y el SDK de Android.

```bash
git clone https://github.com/HermesCarrero/simpleGym.git
cd simpleGym
npm install
npx expo run:android
```

No funciona en Expo Go, porque la alarma usa código nativo.

Licencia [MIT](LICENSE).

</details>
