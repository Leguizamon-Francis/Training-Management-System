// Rutinas que el alumno completa desde el celular, con un link y sin usuario (como una planilla compartida).
// El profesor crea el link desde la lista de rutinas; el alumno ve un día por vez (y en la "Planilla 6 semanas",
// una semana) y puede cambiar cualquier campo de los días. Lo que guarda va a la misma rutina, así el profesor lo ve
// al abrirla.
import crypto from "node:crypto";
import type { Prisma, TipoBloque } from "@prisma/client";
import { ErrorHttp } from "../../lib/errores";
import { hoyComoTexto, sumarDias, textoDesdeFecha } from "../../lib/fechas";
import { prisma } from "../../lib/prisma";
import * as modeloRutina3 from "./modelo-rutina-3";
import * as planilla6Semanas from "./planilla-6-semanas";

type Valores = Record<string, string>;
type Ediciones = Record<string, string>; // campo → fecha y hora ISO del último cambio del alumno


// El link deja de funcionar un mes después del "hasta" de la rutina (el profesor también lo puede cortar).
const DIAS_LINK_DESPUES_DEL_FIN = 30;

// Modelos con vista para el celular: la estructura de los días (qué campo guarda cada dato), los campos que el alumno
// puede cambiar, los que solo ve (el link del video de cada ejercicio) y, si el modelo tiene cuentas, los campos que calcula el sistema (se mandan ya calculados).
const DIAS_6_SEMANAS = planilla6Semanas.estructuraPlanilla6Semanas();
const DIAS_MODELO_3 = modeloRutina3.estructuraParaAlumno();
const VISTAS: Partial<Record<TipoBloque, { dias: unknown; editables: Set<string>; soloLectura: Set<string>; calcular?: (valores: Valores) => Valores; extra?: object }>> = {
  PLANILLA_6_SEMANAS: {
    dias: DIAS_6_SEMANAS,
    editables: planilla6Semanas.camposDeLosDias(DIAS_6_SEMANAS),
    soloLectura: planilla6Semanas.camposDeVideo(DIAS_6_SEMANAS),
  },
  MODELO_RUTINA_3: {
    dias: DIAS_MODELO_3,
    editables: modeloRutina3.camposEditablesParaAlumno(DIAS_MODELO_3),
    soloLectura: modeloRutina3.camposDeVideo(DIAS_MODELO_3),
    calcular: (valores) => modeloRutina3.calcular(valores).campos,
    extra: { bloques: modeloRutina3.BLOQUES, marcado: modeloRutina3.MARCADO },
  },
};

// ---------- Del lado del profesor (con sesión) ----------

// Devuelve el link de la rutina; si no tenía, lo crea. Siempre el mismo hasta que se deje de compartir.
export async function compartirRutina(id: number) {
  const rutina = await prisma.rutina.findUnique({ where: { id }, select: { tipo: true, linkAlumno: true } });
  if (!rutina) throw new ErrorHttp(404, "Rutina no encontrada");
  if (!VISTAS[rutina.tipo]) {
    throw new ErrorHttp(400, "Este modelo de rutina todavía no se puede compartir con el alumno.");
  }
  if (rutina.linkAlumno) return { linkAlumno: rutina.linkAlumno };
  const linkAlumno = crypto.randomBytes(24).toString("base64url"); // 32 caracteres al azar: imposible de adivinar
  await prisma.rutina.update({ where: { id }, data: { linkAlumno } });
  return { linkAlumno };
}

// Corta el link: el que lo tenga ya no entra. Si se vuelve a compartir, sale un link nuevo.
export async function dejarDeCompartir(id: number) {
  const rutina = await prisma.rutina.findUnique({ where: { id }, select: { id: true } });
  if (!rutina) throw new ErrorHttp(404, "Rutina no encontrada");
  await prisma.rutina.update({ where: { id }, data: { linkAlumno: null } });
}

// Al guardar desde el editor (que manda la planilla entera), los campos que el alumno cambió después de que se
// abrió la rutina (leidaEn) conservan lo del alumno: si no, se perderían cambios que el profesor nunca vio.
export function conservarCambiosDelAlumno(nuevos: Valores, actuales: Valores, ediciones: Ediciones, leidaEn: Date) {
  const resultado = { ...nuevos };
  for (const [campo, cuando] of Object.entries(ediciones)) {
    if (new Date(cuando) > leidaEn && campo in actuales) resultado[campo] = actuales[campo];
  }
  return resultado;
}

// ---------- Del lado del alumno (sin sesión: corre dentro del gimnasio del link) ----------

async function buscarPorLink(link: string) {
  const rutina = await prisma.rutina.findUnique({ where: { linkAlumno: link } });
  const vista = rutina && VISTAS[rutina.tipo];
  if (!rutina || !vista) {
    throw new ErrorHttp(404, "Este link no existe o ya no está activo. Pedile a tu profesor uno nuevo.");
  }
  if (hoyComoTexto() > sumarDias(textoDesdeFecha(rutina.hasta), DIAS_LINK_DESPUES_DEL_FIN)) {
    throw new ErrorHttp(410, "Esta rutina ya terminó. Pedile a tu profesor la nueva.");
  }
  return { rutina, vista };
}

export async function rutinaParaAlumno(link: string) {
  const { rutina, vista } = await buscarPorLink(link);
  const todos = rutina.valores as Valores;
  // Solo los campos de los días: nada más de la base viaja al celular.
  const valores: Valores = {};
  for (const campo of [...vista.editables, ...vista.soloLectura]) if (todos[campo]) valores[campo] = todos[campo];
  return {
    modelo: rutina.tipo,
    ...vista.extra,
    nombre: todos.nombre?.trim() || null,
    deporte: todos.deporte?.trim() || null,
    desde: textoDesdeFecha(rutina.desde),
    hasta: textoDesdeFecha(rutina.hasta),
    dias: vista.dias,
    valores,
    calculados: vista.calcular?.(todos) ?? {},
  };
}

// Guarda solo los campos que cambió el alumno, encima de lo último guardado (por si el profesor también la editó).
export async function guardarCambiosDelAlumno(link: string, cambios: Valores) {
  const { rutina, vista } = await buscarPorLink(link);
  const invalido = Object.keys(cambios).find((campo) => !vista.editables.has(campo));
  if (invalido) throw new ErrorHttp(400, `El campo ${invalido} no es parte de la rutina`);
  const id = rutina.id;
  const ahora = new Date();

  const valores = await prisma.$transaction(async (tx) => {
    // Bloquea la fila hasta terminar: dos guardados al mismo tiempo no se pisan.
    await tx.$queryRaw`SELECT id FROM "Rutina" WHERE id = ${id} FOR UPDATE`;
    const actual = await tx.rutina.findUniqueOrThrow({ where: { id }, select: { valores: true, edicionesAlumno: true } });
    const ediciones: Ediciones = { ...(actual.edicionesAlumno as Ediciones) };
    for (const campo of Object.keys(cambios)) ediciones[campo] = ahora.toISOString();
    const valores: Valores = { ...(actual.valores as Valores), ...cambios };
    await tx.rutina.update({
      where: { id },
      data: {
        valores: valores as Prisma.InputJsonObject,
        edicionesAlumno: ediciones,
        alumnoEditoEn: ahora,
      },
    });
    return valores;
  });
  // Las cuentas con lo recién guardado, para que el celular muestre los totales al día.
  return { guardadoEn: ahora, calculados: vista.calcular?.(valores) ?? {} };
}
