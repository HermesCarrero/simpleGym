const claro = {
  tinta: '#15171c',
  textoSuave: '#565c66',
  linea: '#d9dce1',
  fondo: '#ffffff',
  fondoSuave: '#f1f2f4',
  bordeCampo: '#858b95',
  velo: 'rgba(15,17,22,0.68)',
  error: '#b91c24',
  /** Fondo de la barra de descanso. */
  barra: '#15171c',
};

export type Paleta = typeof claro;

export const paletas: { light: Paleta; dark: Paleta } = {
  light: claro,
  dark: {
    tinta: '#f1f2f4',
    textoSuave: '#a9afb9',
    linea: '#2e323a',
    fondo: '#121419',
    fondoSuave: '#1e2128',
    bordeCampo: '#7d8490',
    velo: 'rgba(0,0,0,0.68)',
    error: '#ff8f94',
    barra: '#1e2128',
  },
};

/** No cambian con el modo. */
export const fijos = {
  blanco: '#ffffff',
  tinta: '#15171c',
  bordeCampo: '#858b95',
  descanso: '#f2b705',
  discoCentro: '#c9ced6',
  lineaDescanso: '#4a4f59',
};

export const coloresUsuario = {
  azul: '#1746b3',
  rojo: '#b91c24',
  verde: '#1a6e3a',
  morado: '#6b2fa0',
  naranja: '#9a4a00',
  turquesa: '#0b6670',
  rosa: '#a81d63',
  gris: '#4a4f59',
};

export type ColorUsuario = keyof typeof coloresUsuario;

export const avataresUsuario = {
  caballero: 'Caballero',
  mago: 'Mago',
  dragon: 'Dragón',
  princesa: 'Princesa',
  vikingo: 'Vikingo',
  elfa: 'Elfa',
  orco: 'Orco',
  esqueleto: 'Esqueleto',
};

export type AvatarUsuario = keyof typeof avataresUsuario;

// En Android el peso va en la familia, sin fontWeight.
export const fuentes = {
  texto: 'Barlow_400Regular',
  textoMedio: 'Barlow_500Medium',
  textoFuerte: 'Barlow_600SemiBold',
  titulo: 'BarlowCondensed_600SemiBold',
  tituloFuerte: 'BarlowCondensed_700Bold',
};

export const tamanos = {
  nombreMenu: 68,
  nombreMenuMinimo: 27,
  tituloPantalla: 44,
  tituloCabecera: 38,
  nombreTarjeta: 38,
  nombreTarjetaMinimo: 23,
  campo: 20,
  tituloDialogo: 32,
  tituloEnCurso: 30,
  tituloSeccion: 27,
  botonGrande: 22,
  botonContinuar: 21,
  fila: 19,
  boton: 18,
  texto: 16,
  nota: 15,
  cifra: 26,
  pestana: 17,
  columna: 14,
  botonCabecera: 17,
  diaGuardado: 46,
  ejerciciosGuardado: 18,
  cifraGuardada: 23,
  cifraRueda: 76,
  rapido: 17,
  cuentaBarra: 50,
  cuentaPestana: 20,
  record: 56,
  cifraResumen: 46,
  marcaPunto: 24,
};

export const medidas = {
  radio: 8,
  radioTarjeta: 12,
  radioDialogo: 16,
  margen: 20,
  zonaTactil: 48,
  cabeceraMenu: 250,
  discoMenu: 330,
  botonGrande: 76,
  botonContinuar: 64,
  fila: 76,
  iconoFila: 26,
  radioCampo: 6,
  separacionPestanas: 6,
  columnaSerie: 40,
  filaGuardado: 104,
  columnaFecha: 58,
  tarjetaUsuario: 116,
  filaRueda: 84,
  lineaDescanso: 6,
  avatarTarjeta: 96,
  avatarMenu: 192,
  opcionAvatar: 72,
  avatarOpcion: 64,
  grafica: 190,
  lineaMini: 32,
  barraSemana: 24,
};
