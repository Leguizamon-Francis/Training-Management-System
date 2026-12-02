import assert from "node:assert/strict";
import { test } from "node:test";
import { calcular, calcularDia, CAMPOS_CALCULADOS, camposEditablesParaAlumno, DIAS, estructuraParaAlumno, MARCADO } from "./modelo-rutina-3";

test("volumen por fila solo con series, repeticiones y peso numéricos", () => {
  const { campos } = calcularDia({ C8: "Sentadilla", D8: "4", E8: "6", F8: "80", C9: "Plancha", D9: "3", E9: "8-10", F9: "", C10: "Peso muerto", D10: "3", E10: "8", F10: "60,5" }, 1);
  assert.equal(campos.G8, "1.920");
  assert.equal(campos.G9, "");
  assert.equal(campos.G10, "1.452");
});

test("totales, progreso y resumen por bloque", () => {
  const { campos, progreso, volumenPorBloque } = calcularDia({
    B8: "Entrada en calor", C8: "Movilidad", D8: "2", E8: "10", J8: MARCADO,
    B15: "Bloque principal", C15: "Sentadilla", D15: "4", E15: "6", F15: "1.000", J15: MARCADO,
    B16: "Bloque principal", C16: "Remo", D16: "3", E16: "10", F16: "22",
    B20: "Bloque principal", // fila sin ejercicio: no cuenta como ejercicio
  }, 1);
  assert.equal(campos.B5, "3");
  assert.equal(campos.D5, "9");
  assert.equal(campos.F5, "24.660");
  assert.equal(campos.H5, "67 %");
  assert.equal(Math.round(progreso * 100), 67);
  assert.equal(campos.C25, "2"); // Bloque principal
  assert.equal(campos.E25, "24.660");
  assert.deepEqual(volumenPorBloque, [0, 0, 24660, 0]);
});

test("cada día tiene sus propias cuentas", () => {
  const { campos, dias } = calcular({
    B8: "Entrada en calor", C8: "Sentadilla", D8: "4", E8: "6", F8: "80", J8: MARCADO,
    D3_B8: "Accesorios", D3_C8: "Remo", D3_D8: "3", D3_E8: "10", D3_F8: "20",
  });
  assert.equal(campos.F5, "1.920");
  assert.equal(campos.D3_F5, "600");
  assert.equal(campos.D3_G8, "600");
  assert.equal(campos.D2_B5, "0");
  assert.equal(campos.D3_H5, "0 %");
  assert.equal(dias.length, DIAS);
  assert.equal(dias[0].progreso, 1);
  assert.deepEqual(dias[2].volumenPorBloque, [0, 0, 0, 600]);
});

test("planilla vacía: todo en cero y los campos calculados son los esperados", () => {
  const { campos, dias } = calcular({});
  assert.equal(campos.B5, "0");
  assert.equal(campos.D5_H5, "0 %");
  assert.ok(dias.every((d) => d.progreso === 0));
  assert.equal(CAMPOS_CALCULADOS.size, DIAS * (13 + 4 + 12));
});

test("vista del alumno: campos editables sin los calculados", () => {
  const dias = estructuraParaAlumno();
  const editables = camposEditablesParaAlumno(dias);
  assert.equal(dias.length, DIAS);
  assert.equal(editables.size, DIAS * 13 * 9);
  assert.ok(editables.has("C8") && editables.has("D5_J20"));
  assert.ok([...editables].every((campo) => !CAMPOS_CALCULADOS.has(campo)));
});
