import { rgb, type PDFFont, type PDFPage } from "pdf-lib";

// "Modelo Rutina 3": cinco días de gimnasio, cada uno en una hoja A4 horizontal, hechos del Excel "rutina esqueleto"
// (que trae un solo día). Lo usan el generador de la planilla (scripts/generar-plantillas.ts) y el servidor al armar
// el PDF de cada rutina, que completa las cuentas del Excel de cada día (volumen, totales, resumen por bloque,
// progreso) y dibuja su gráfico y su barra de progreso.
// Cada ejercicio tiene bloque, nombre, series/repeticiones/peso de 4 semanas, volumen, descanso, info, completado e
// intensidad. Como en el Excel, el volumen y los totales se calculan con la semana 4.
// Los campos del Día 1 se llaman como la celda del Excel (B8 bloque, C8-E8 semana 1, F8-H8 semana 2, I8-K8 semana 3,
// L8-N8 semana 4, O8 volumen, P8 descanso, Q8 info, R8 completado, S8 intensidad); el nombre del ejercicio, que en el
// Excel no tiene columna propia, es EJ8, y el link del video de YouTube que muestra la técnica, VID8. Los de los otros días llevan delante el día (D2_B8, D2_EJ8…). Nombre, edad y
// deporte se agregaron arriba y son el mismo campo en las cinco hojas.

export const ANCHO_HOJA = 841.89;
export const ALTO_HOJA = 595.28;
const MARGEN = 20;
const ANCHO_UTIL = ANCHO_HOJA - 2 * MARGEN;

export const AZUL = rgb(0x3c / 255, 0x5e / 255, 0x8f / 255);
export const CELESTE = rgb(0xd9 / 255, 0xe3 / 255, 0xf7 / 255);
export const RAYADO = rgb(0xf9 / 255, 0xf9 / 255, 0xff / 255);

export const TITULO = "Prototipo de Rutina de Gimnasio";
export const DIAS = 5;
export const SEMANAS = 4;
// Columnas del Excel con series, repeticiones y peso de cada semana. Las cuentas usan la última.
export const LETRAS_SEMANAS = [
  ["C", "D", "E"],
  ["F", "G", "H"],
  ["I", "J", "K"],
  ["L", "M", "N"],
] as const;
const [SERIES, REPETICIONES, PESO] = LETRAS_SEMANAS[SEMANAS - 1];

// Nombre del campo de una celda en un día (1 a DIAS).
export const campoDelDia = (dia: number, celda: string) => (dia === 1 ? celda : `D${dia}_${celda}`);
export const BLOQUES = ["Entrada en calor", "Bloque de potencia", "Bloque principal", "Accesorios"];
// Filas de ejercicios del Excel (8 a 22) con el bloque que traen de entrada.
export const EJERCICIOS = [0, 0, 0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3].map((bloque, i) => ({ fila: 8 + i, bloque: BLOQUES[bloque] }));
export const FILAS_RESUMEN = BLOQUES.map((bloque, i) => ({ fila: 25 + i, bloque }));

// Columnas de la tabla de ejercicios (letra del Excel, título, ancho relativo y, en las de cada semana, cuál es).
interface Columna {
  letra: string;
  titulo: string;
  ancho: number;
  semana?: number; // desde 0
}
export const COLUMNAS: Columna[] = [
  { letra: "B", titulo: "Bloque", ancho: 23 },
  { letra: "EJ", titulo: "Ejercicio", ancho: 26 },
  { letra: "VID", titulo: "Video", ancho: 14 },
  ...LETRAS_SEMANAS.flatMap(([series, repeticiones, peso], semana) => [
    { letra: series, titulo: "Series", ancho: 7, semana },
    { letra: repeticiones, titulo: "Reps", ancho: 7, semana },
    { letra: peso, titulo: "Peso (kg)", ancho: 8, semana },
  ]),
  { letra: "O", titulo: `Volumen sem. ${SEMANAS} (kg)`, ancho: 11 },
  { letra: "P", titulo: "Descanso", ancho: 10 },
  { letra: "Q", titulo: "Info ejercicio", ancho: 20 },
  { letra: "R", titulo: "Completado", ancho: 12 },
  { letra: "S", titulo: "Intensidad", ancho: 11 },
];

export const TOTALES = [
  { campo: "B5", titulo: "Ejercicios totales" },
  { campo: "L5", titulo: `Series totales (semana ${SEMANAS})` },
  { campo: "N5", titulo: `Volumen total (kg, semana ${SEMANAS})` },
  { campo: "P5", titulo: "Progreso de sesión" },
];

export interface Rect {
  x: number;
  y: number; // borde de abajo (coordenadas de PDF)
  ancho: number;
  alto: number;
}

const ALTO_TITULO = 28;
const ALTO_DATOS = 18;
const ALTO_ETIQUETA_TOTAL = 14;
const ALTO_VALOR_TOTAL = 24;
const ALTO_GRUPO = 13; // "Semana 1"… arriba de series, repeticiones y peso
const ALTO_ENCABEZADO = 20;
export const ALTO_FILA = 18;
const ALTO_FILA_RESUMEN = 17;
const SEPARACION = 7;
const SEPARACION_TOTALES = 8;
const ANCHO_RESUMEN = 330;

// Posición de cada parte de la hoja.
export function geometria() {
  let arriba = ALTO_HOJA - MARGEN;
  const bajar = (alto: number) => {
    arriba -= alto;
    return arriba;
  };

  const titulo: Rect = { x: MARGEN, y: bajar(ALTO_TITULO), ancho: ANCHO_UTIL, alto: ALTO_TITULO };
  bajar(SEPARACION);
  const datos = { y: bajar(ALTO_DATOS), alto: ALTO_DATOS };
  bajar(SEPARACION);

  const anchoTotal = (ANCHO_UTIL - 3 * SEPARACION_TOTALES) / 4;
  const yEtiquetas = bajar(ALTO_ETIQUETA_TOTAL);
  const yValores = bajar(ALTO_VALOR_TOTAL);
  const totales = TOTALES.map((total, i) => {
    const x = MARGEN + i * (anchoTotal + SEPARACION_TOTALES);
    return {
      ...total,
      etiqueta: { x, y: yEtiquetas, ancho: anchoTotal, alto: ALTO_ETIQUETA_TOTAL },
      valor: { x, y: yValores, ancho: anchoTotal, alto: ALTO_VALOR_TOTAL },
    };
  });
  // En "Progreso de sesión" el número ocupa la mitad izquierda y la barra la derecha.
  const progreso = totales[3].valor;
  const barra: Rect = { x: progreso.x + progreso.ancho / 2, y: progreso.y + 7, ancho: progreso.ancho / 2 - 8, alto: progreso.alto - 14 };
  totales[3].valor = { ...progreso, ancho: progreso.ancho / 2 };
  bajar(SEPARACION + 2);

  const totalRelativo = COLUMNAS.reduce((suma, c) => suma + c.ancho, 0);
  let x = MARGEN;
  const columnas = COLUMNAS.map((c) => {
    const ancho = (c.ancho / totalRelativo) * ANCHO_UTIL;
    const columna = { ...c, x, ancho };
    x += ancho;
    return columna;
  });
  const grupo = { y: bajar(ALTO_GRUPO), alto: ALTO_GRUPO };
  const encabezado = { y: bajar(ALTO_ENCABEZADO), alto: ALTO_ENCABEZADO };
  const filas = EJERCICIOS.map((ejercicio) => ({ ...ejercicio, y: bajar(ALTO_FILA) }));
  bajar(SEPARACION + 3);

  const anchosResumen = [ANCHO_RESUMEN * 0.4, ANCHO_RESUMEN * 0.2, ANCHO_RESUMEN * 0.2, ANCHO_RESUMEN * 0.2];
  const xResumen = anchosResumen.map((_, i) => MARGEN + anchosResumen.slice(0, i).reduce((s, a) => s + a, 0));
  const topeResumen = arriba;
  const resumen = {
    columnas: ["Resumen por bloque", "Ejercicios", `Series (sem. ${SEMANAS})`, `Volumen sem. ${SEMANAS} (kg)`].map((titulo, i) => ({
      titulo,
      x: xResumen[i],
      ancho: anchosResumen[i],
      letra: "BKLM"[i],
    })),
    encabezado: { y: bajar(ALTO_FILA_RESUMEN), alto: ALTO_FILA_RESUMEN },
    filas: FILAS_RESUMEN.map((fila) => ({ ...fila, y: bajar(ALTO_FILA_RESUMEN), alto: ALTO_FILA_RESUMEN })),
  };
  const xGrafico = MARGEN + ANCHO_RESUMEN + 24;
  const grafico: Rect = { x: xGrafico, y: MARGEN, ancho: ANCHO_HOJA - MARGEN - xGrafico, alto: topeResumen - MARGEN };

  return { titulo, datos, totales, barra, columnas, grupo, encabezado, filas, resumen, grafico };
}

// ---------- Cuentas (las mismas del Excel) ----------

type Valores = Record<string, string>;
export const MARCADO = "Sí"; // valor guardado de una casilla "Completado" tildada

// "40", "32,5", "1.250", "1.250,5" → número; vacío o texto (ej.: "8-10") → null.
function aNumero(texto: string | undefined) {
  const limpio = (texto ?? "").trim().replace(/\s/g, "");
  if (!limpio) return null;
  const sinMiles = /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(limpio) ? limpio.replace(/\./g, "") : limpio;
  const numero = Number(sinMiles.replace(",", "."));
  return Number.isFinite(numero) ? numero : null;
}

export const formatear = (numero: number) => numero.toLocaleString("es-AR", { maximumFractionDigits: 2 });

// Cuentas de un día.
export function calcularDia(valores: Valores, dia: number) {
  const celda = (nombre: string) => campoDelDia(dia, nombre);
  const campos: Valores = {};
  const porBloque = BLOQUES.map(() => ({ ejercicios: 0, series: 0, volumen: 0 }));
  let ejercicios = 0;
  let series = 0;
  let volumen = 0;
  let completados = 0;

  for (const { fila, bloque: bloqueDeEntrada } of EJERCICIOS) {
    const nombre = (valores[celda(`EJ${fila}`)] ?? "").trim();
    const s = aNumero(valores[celda(`${SERIES}${fila}`)]);
    const r = aNumero(valores[celda(`${REPETICIONES}${fila}`)]);
    const p = aNumero(valores[celda(`${PESO}${fila}`)]);
    // Como en el Excel: el volumen sale de la última semana, solo si series, repeticiones y peso son números.
    const v = s !== null && r !== null && p !== null ? s * r * p : null;
    campos[celda(`O${fila}`)] = v === null ? "" : formatear(v);
    if (nombre) ejercicios++;
    series += s ?? 0;
    volumen += v ?? 0;
    if (valores[celda(`R${fila}`)] === MARCADO) completados++;

    const bloque = BLOQUES.indexOf(valores[celda(`B${fila}`)] ?? bloqueDeEntrada); // sin valor guardado, el que trae la planilla
    if (bloque >= 0) {
      if (nombre) porBloque[bloque].ejercicios++;
      porBloque[bloque].series += s ?? 0;
      porBloque[bloque].volumen += v ?? 0;
    }
  }

  const progreso = ejercicios > 0 ? Math.min(1, completados / ejercicios) : 0;
  campos[celda("B5")] = String(ejercicios);
  campos[celda("L5")] = formatear(series);
  campos[celda("N5")] = formatear(volumen);
  campos[celda("P5")] = `${Math.round(progreso * 100)} %`;
  FILAS_RESUMEN.forEach(({ fila }, i) => {
    campos[celda(`K${fila}`)] = String(porBloque[i].ejercicios);
    campos[celda(`L${fila}`)] = formatear(porBloque[i].series);
    campos[celda(`M${fila}`)] = formatear(porBloque[i].volumen);
  });

  return { campos, progreso, volumenPorBloque: porBloque.map((b) => b.volumen) };
}

// Cuentas de los cinco días: los campos de todos juntos y, por día, lo que se dibuja en su hoja.
export function calcular(valores: Valores) {
  const dias = Array.from({ length: DIAS }, (_, i) => calcularDia(valores, i + 1));
  return {
    campos: Object.assign({}, ...dias.map((d) => d.campos)) as Valores,
    dias: dias.map(({ progreso, volumenPorBloque }) => ({ progreso, volumenPorBloque })),
  };
}

// Nombres de los campos que completa el sistema (de solo lectura en la planilla).
export const CAMPOS_CALCULADOS = new Set(Object.keys(calcular({}).campos));

// ---------- Partes que se dibujan al armar el PDF ----------

const NEGRO = rgb(0.1, 0.1, 0.12);
const GRIS = rgb(0.45, 0.45, 0.5);
const GRIS_CLARO = rgb(0.85, 0.85, 0.88);

function centrado(pagina: PDFPage, fuente: PDFFont, texto: string, x: number, ancho: number, y: number, tamanio: number, color = NEGRO) {
  pagina.drawText(texto, { x: x + (ancho - fuente.widthOfTextAtSize(texto, tamanio)) / 2, y, size: tamanio, font: fuente, color });
}

// Corta un texto en renglones que entren en el ancho dado.
function renglones(texto: string, fuente: PDFFont, tamanio: number, ancho: number) {
  const lineas: string[] = [];
  for (const palabra of texto.split(" ")) {
    const ultima = lineas.at(-1);
    if (ultima !== undefined && fuente.widthOfTextAtSize(`${ultima} ${palabra}`, tamanio) <= ancho) lineas[lineas.length - 1] = `${ultima} ${palabra}`;
    else lineas.push(palabra);
  }
  return lineas;
}

export function dibujarBarraProgreso(pagina: PDFPage, progreso: number) {
  const { barra } = geometria();
  pagina.drawRectangle({ ...rectPdf(barra), color: GRIS_CLARO });
  if (progreso > 0) pagina.drawRectangle({ x: barra.x, y: barra.y, width: barra.ancho * progreso, height: barra.alto, color: AZUL });
}

// Gráfico de barras "Distribución de volumen por bloque (kg)", como el del Excel.
export function dibujarGrafico(pagina: PDFPage, fuente: PDFFont, volumenPorBloque: number[]) {
  const { grafico: g } = geometria();
  pagina.drawRectangle({ ...rectPdf(g), borderColor: GRIS_CLARO, borderWidth: 1 });
  centrado(pagina, fuente, `Distribución de volumen por bloque (kg, semana ${SEMANAS})`, g.x, g.ancho, g.y + g.alto - 16, 9);

  const zona = { x: g.x + 16, y: g.y + 30, ancho: g.ancho - 32, alto: g.alto - 62 };
  pagina.drawLine({ start: { x: zona.x, y: zona.y }, end: { x: zona.x + zona.ancho, y: zona.y }, thickness: 1, color: GRIS });

  const maximo = Math.max(...volumenPorBloque);
  const lugar = zona.ancho / volumenPorBloque.length;
  const anchoBarra = lugar * 0.55;
  volumenPorBloque.forEach((volumen, i) => {
    const x = zona.x + i * lugar + (lugar - anchoBarra) / 2;
    const alto = maximo > 0 ? (volumen / maximo) * (zona.alto - 12) : 0;
    if (alto > 0) pagina.drawRectangle({ x, y: zona.y, width: anchoBarra, height: alto, color: AZUL });
    centrado(pagina, fuente, formatear(volumen), x, anchoBarra, zona.y + alto + 3, 7, GRIS);
    renglones(BLOQUES[i], fuente, 7, lugar - 4).forEach((linea, n) =>
      centrado(pagina, fuente, linea, zona.x + i * lugar, lugar, zona.y - 10 - n * 8.5, 7, GRIS),
    );
  });
  if (maximo === 0) centrado(pagina, fuente, "Sin volumen cargado", zona.x, zona.ancho, zona.y + zona.alto / 2, 8, GRIS);
}

export const rectPdf = (r: Rect) => ({ x: r.x, y: r.y, width: r.ancho, height: r.alto });

// ---------- Vista del celular para el alumno (rutina-alumno.service.ts) ----------
// Qué campo guarda cada dato de cada día. El alumno puede cambiar todo lo de los días salvo lo que calcula el sistema.

export interface SemanaParaAlumno {
  series: string;
  repeticiones: string;
  peso: string;
}

export interface EjercicioParaAlumno {
  bloque: string;
  ejercicio: string;
  video: string; // link de YouTube: lo escribe el profesor, el alumno solo lo mira
  semanas: SemanaParaAlumno[];
  volumen: string; // calculado (con la última semana)
  descanso: string;
  info: string;
  completado: string;
  intensidad: string;
}

export interface DiaParaAlumno {
  titulo: string;
  totales: { ejercicios: string; series: string; volumen: string; progreso: string }; // calculados
  ejercicios: EjercicioParaAlumno[];
}

export function estructuraParaAlumno(): DiaParaAlumno[] {
  return Array.from({ length: DIAS }, (_, i) => {
    const dia = i + 1;
    const celda = (nombre: string) => campoDelDia(dia, nombre);
    return {
      titulo: `Día ${dia}`,
      totales: { ejercicios: celda("B5"), series: celda("L5"), volumen: celda("N5"), progreso: celda("P5") },
      ejercicios: EJERCICIOS.map(({ fila }) => ({
        bloque: celda(`B${fila}`),
        ejercicio: celda(`EJ${fila}`),
        video: celda(`VID${fila}`),
        semanas: LETRAS_SEMANAS.map(([series, repeticiones, peso]) => ({
          series: celda(`${series}${fila}`),
          repeticiones: celda(`${repeticiones}${fila}`),
          peso: celda(`${peso}${fila}`),
        })),
        volumen: celda(`O${fila}`),
        descanso: celda(`P${fila}`),
        info: celda(`Q${fila}`),
        completado: celda(`R${fila}`),
        intensidad: celda(`S${fila}`),
      })),
    };
  });
}

// Campos que el alumno puede cambiar: los de los ejercicios, menos el volumen y el video.
export function camposEditablesParaAlumno(dias: DiaParaAlumno[]) {
  const campos = new Set<string>();
  for (const dia of dias) {
    for (const { volumen: _calculado, video: _delProfesor, semanas, ...otros } of dia.ejercicios) {
      for (const campo of [...Object.values(otros), ...semanas.flatMap((semana) => Object.values(semana))]) campos.add(campo);
    }
  }
  return campos;
}

// Campos con el link del video de cada ejercicio: el alumno los ve pero no los cambia.
export const camposDeVideo = (dias: DiaParaAlumno[]) => new Set(dias.flatMap((dia) => dia.ejercicios.map((e) => e.video)));
