import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { Contador } from "./limite";

beforeEach(() => mock.timers.enable({ apis: ["Date", "setInterval"], now: 0 }));
afterEach(() => mock.timers.reset());

test("cuenta por clave dentro de la ventana", () => {
  const contador = new Contador(10 * 60_000);
  assert.equal(contador.sumar("ip-a"), 1);
  assert.equal(contador.sumar("ip-a"), 2);
  assert.equal(contador.sumar("ip-b"), 1);
  assert.equal(contador.cantidad("ip-a"), 2);
  assert.equal(contador.cantidad("ip-c"), 0);
});

test("la ventana empieza con el primer evento y al terminar se cuenta de nuevo", () => {
  const contador = new Contador(10 * 60_000);
  contador.sumar("ip");
  mock.timers.tick(4 * 60_000);
  contador.sumar("ip");
  assert.equal(contador.minutosRestantes("ip"), 6);
  mock.timers.tick(6 * 60_000);
  assert.equal(contador.cantidad("ip"), 0);
  assert.equal(contador.minutosRestantes("ip"), 0);
  assert.equal(contador.sumar("ip"), 1);
});

test("borrar vuelve a cero", () => {
  const contador = new Contador(60_000);
  contador.sumar("ip");
  contador.borrar("ip");
  assert.equal(contador.cantidad("ip"), 0);
});
