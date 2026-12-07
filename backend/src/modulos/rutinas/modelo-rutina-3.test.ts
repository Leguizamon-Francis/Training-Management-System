import assert from "node:assert/strict";
import { test } from "node:test";
import { calcular, calcularDia, CAMPOS_CALCULADOS, camposDeVideo, camposEditablesParaAlumno, DIAS, estructuraParaAlumno, MARCADO } from "./modelo-rutina-3";
import { camposDeLosDias, camposDeVideo as videosDePlanilla, estructuraPlanilla6Semanas } from "./planilla-6-semanas";

// Series, repeticiones y peso de la semana 4 están en las columnas L, M y N; las de las semanas 1 a 3 no entran en las cuentas.

test("volumen por fila con la semana 4, solo si series, repeticiones y peso son números", () => {
  const { campos } = calcularDia({
    EJ8: "Sentadilla", C8: "5", D8: "5", E8: "50", L8: "4", M8: "6", N8: "80",
    EJ9: "Plancha", L9: "3", M9: "8-10", N9: "",
    EJ10: "Peso muerto", L10: "3", M10: "8", N10: "60,5",
    EJ11: "Remo", C11: "3", D11: "10", E11: "20", // solo semana 1: sin volumen
  }, 1);
  assert.equal(campos.O8, "1.920");
  assert.equal(campos.O9, "");
  assert.equal(campos.O10, "1.452");
  assert.equal(campos.O11, "");
});

test("totales, progreso y resumen por bloque", () => {
  const { campos, progreso, volumenPorBloque } = calcularDia({
    B8: "Entrada en calor", EJ8: "Movilidad", L8: "2", M8: "10", R8: MARCADO,
    B17: "Bloque principal", EJ17: "Sentadilla", L17: "4", M17: "6", N17: "1.000", R17: MARCADO,
    B18: "Bloque principal", EJ18: "Remo", L18: "3", M18: "10", N18: "22",
    B22: "Bloque principal", // fila sin ejercicio: no cuenta como ejercicio
  }, 1);
  assert.equal(campos.B5, "3");
  assert.equal(campos.L5, "9");
  assert.equal(campos.N5, "24.660");
  assert.equal(campos.P5, "67 %");
  assert.equal(Math.round(progreso * 100), 67);
  assert.equal(campos.K27, "2"); // Bloque principal
  assert.equal(campos.L27, "7");
  assert.equal(campos.M27, "24.660");
  assert.deepEqual(volumenPorBloque, [0, 0, 24660, 0]);
});

test("sin bloque guardado se usa el que trae la planilla", () => {
  // Filas 8-13 Entrada en calor, 14-16 Bloque de potencia, 17-19 Bloque principal, 20-22 Accesorios.
  const { volumenPorBloque } = calcularDia({ EJ14: "Saltos", L14: "3", M14: "5", N14: "10", EJ22: "Curl", L22: "2", M22: "10", N22: "5" }, 1);
  assert.deepEqual(volumenPorBloque, [0, 150, 0, 100]);
});

test("cada día tiene sus propias cuentas", () => {
  const { campos, dias } = calcular({
    B8: "Entrada en calor", EJ8: "Sentadilla", L8: "4", M8: "6", N8: "80", R8: MARCADO,
    D3_B8: "Accesorios", D3_EJ8: "Remo", D3_L8: "3", D3_M8: "10", D3_N8: "20",
  });
  assert.equal(campos.N5, "1.920");
  assert.equal(campos.D3_N5, "600");
  assert.equal(campos.D3_O8, "600");
  assert.equal(campos.D2_B5, "0");
  assert.equal(campos.D3_P5, "0 %");
  assert.equal(dias.length, DIAS);
  assert.equal(dias[0].progreso, 1);
  assert.deepEqual(dias[2].volumenPorBloque, [0, 0, 0, 600]);
});

test("planilla vacía: todo en cero y los campos calculados son los esperados", () => {
  const { campos, dias } = calcular({});
  assert.equal(campos.B5, "0");
  assert.equal(campos.D5_P5, "0 %");
  assert.ok(dias.every((d) => d.progreso === 0));
  assert.equal(CAMPOS_CALCULADOS.size, DIAS * (15 + 4 + 12));
});

test("vista del alumno: campos editables sin los calculados", () => {
  const dias = estructuraParaAlumno();
  const editables = camposEditablesParaAlumno(dias);
  assert.equal(dias.length, DIAS);
  assert.equal(dias[0].ejercicios.length, 15);
  assert.equal(dias[0].ejercicios[0].semanas.length, 4);
  // Por ejercicio: bloque, nombre, 4 semanas × 3, descanso, info, completado e intensidad.
  assert.equal(editables.size, DIAS * 15 * 18);
  assert.ok(editables.has("EJ8") && editables.has("C8") && editables.has("D5_S22"));
  assert.ok([...editables].every((campo) => !CAMPOS_CALCULADOS.has(campo)));
});

test("el video de cada ejercicio lo ve el alumno pero no lo puede cambiar (en los dos modelos con link)", () => {
  const dias = estructuraParaAlumno();
  const videos = camposDeVideo(dias);
  assert.equal(videos.size, DIAS * 15);
  assert.ok(videos.has("VID8") && videos.has("D5_VID22"));
  const editables = camposEditablesParaAlumno(dias);
  for (const campo of videos) assert.ok(!editables.has(campo), campo);

  const planilla = estructuraPlanilla6Semanas();
  const videosPlanilla = videosDePlanilla(planilla);
  assert.ok(videosPlanilla.has("VID3"));
  const editablesPlanilla = camposDeLosDias(planilla);
  for (const campo of videosPlanilla) assert.ok(!editablesPlanilla.has(campo), campo);
});
