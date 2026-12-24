import type { ReactNode } from "react";
import { Link } from "react-router";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import Typography from "@mui/material/Typography";
import type { Alumno } from "../api/alumnos";
import { panelApi } from "../api/panel";
import { useCarga } from "../hooks/useCarga";
import { textoDiasRestantes, tonoProximaEvaluacion } from "../utils/evaluaciones";
import { formatearFecha, formatearMoneda } from "../utils/formato";
import { ETIQUETAS_ESTADO_CUOTA, tonoEstadoCuota } from "../utils/pagos";
import Insignia from "./Insignia";

// Las pantallas a las que llevan los cuadros muestran un enlace "Apellido, Nombre" para volver a la ficha (VolverAlumno).
const DESDE_FICHA = { desde: "ficha" };

const TITULO = { fontSize: "0.85rem", color: "text.secondary" };
const DETALLE = { fontSize: "0.9rem", color: "text.secondary" };

// Una casilla que lleva a otra pantalla ("seccion": para el mensaje al apoyar el cursor, "Ir a …").
function CasillaEnlace({ a, seccion, children }: { a: string; seccion: string; children: ReactNode }) {
  return (
    <Card sx={{ transition: "border-color 0.15s, box-shadow 0.15s", "&:hover": { borderColor: "primary.main", boxShadow: "var(--sombra-alta)" } }}>
      <CardActionArea
        component={Link}
        to={a}
        state={DESDE_FICHA}
        title={`Ir a ${seccion}`}
        sx={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "flex-start", justifyContent: "flex-start", gap: 0.75, px: 2, py: 1.75 }}
      >
        {children}
      </CardActionArea>
    </Card>
  );
}

function Casilla({ titulo, a, seccion, valor, detalle }: { titulo: string; a: string; seccion: string; valor: ReactNode; detalle: ReactNode }) {
  return (
    <CasillaEnlace a={a} seccion={seccion}>
      <Typography component="span" sx={TITULO}>
        {titulo}
      </Typography>
      <Typography component="span" sx={{ fontSize: "1.1rem", fontWeight: 700 }}>
        {valor}
      </Typography>
      <Typography component="span" sx={DETALLE}>
        {detalle}
      </Typography>
    </CasillaEnlace>
  );
}

// "Membresía: Presencial" (título en gris, valor en el color del texto).
function Linea({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <Box component="span" sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.25rem 0.375rem" }}>
      <Typography component="span" sx={TITULO}>
        {titulo}
      </Typography>
      {children}
    </Box>
  );
}

function hace(dias: number) {
  if (dias === 0) return "Hoy";
  return `Hace ${dias} ${dias === 1 ? "día" : "días"}`;
}

// Cuatro casillas por fila (dos en el celular).
const GRILLA = { display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: "repeat(4, minmax(0, 1fr))" }, gap: 1.5, mb: 2 };

// Lo más importante del alumno a la vista al entrar a su ficha: cada casilla lleva a su pantalla.
// Se vuelve a pedir cuando la ficha se recarga (ej.: después de registrar un pago).
export default function ResumenAlumno({ alumno }: { alumno: Alumno }) {
  const { datos: resumen } = useCarga(() => panelApi.resumenAlumno(alumno.id), [alumno]);
  if (!resumen) return <Box sx={{ ...GRILLA, minHeight: "6.5rem" }} />;

  const { membresia, ultimaAsistencia, proximaEvaluacion, rutina } = resumen;
  const deuda =
    membresia.cuotasAdeudadas > 0
      ? `Debe ${Number(membresia.deudaTotal) > 0 ? `${formatearMoneda(membresia.deudaTotal)} ` : ""}(${membresia.cuotasAdeudadas} ${membresia.cuotasAdeudadas === 1 ? "cuota" : "cuotas"})`
      : "";

  return (
    <Box sx={GRILLA}>
      {/* Membresía, perfil y estado de la cuota, uno por línea; la deuda solo si debe. */}
      <CasillaEnlace a={`/membresias/alumnos/${alumno.id}`} seccion="Membresías">
        <Linea titulo="Membresía:">{membresia.plan ?? "Sin membresía"}</Linea>
        <Linea titulo="Perfil:">{alumno.perfil.nombre}</Linea>
        <Linea titulo="Estado:">
          <Insignia tono={tonoEstadoCuota(membresia.estado)}>{ETIQUETAS_ESTADO_CUOTA[membresia.estado]}</Insignia>
        </Linea>
        {deuda && (
          <Typography component="span" sx={DETALLE}>
            {deuda}
          </Typography>
        )}
      </CasillaEnlace>
      <Casilla
        titulo="Última asistencia"
        a={`/asistencias/${alumno.id}`}
        seccion="Asistencias"
        valor={ultimaAsistencia ? formatearFecha(ultimaAsistencia.fecha) : "—"}
        detalle={ultimaAsistencia ? hace(ultimaAsistencia.diasDesde) : "Todavía no vino"}
      />
      <Casilla
        titulo="Próxima evaluación"
        a={`/evaluaciones/alumnos/${alumno.id}`}
        seccion="Evaluaciones"
        valor={formatearFecha(proximaEvaluacion.fecha)}
        detalle={<Insignia tono={tonoProximaEvaluacion(proximaEvaluacion)}>{textoDiasRestantes(proximaEvaluacion)}</Insignia>}
      />
      <Casilla
        titulo={rutina ? "Rutina hasta el" : "Rutina"}
        a={`/rutinas/${alumno.id}`}
        seccion="Rutinas"
        valor={rutina ? formatearFecha(rutina.hasta) : "—"}
        detalle={
          !rutina ? (
            "Sin rutina"
          ) : rutina.diasRestantes < 0 ? (
            <Insignia tono="alerta">Terminó {hace(-rutina.diasRestantes).toLowerCase()}</Insignia>
          ) : rutina.diasRestantes <= 7 ? (
            <Insignia tono="aviso">{rutina.diasRestantes === 0 ? "Termina hoy" : `Termina en ${rutina.diasRestantes} días`}</Insignia>
          ) : (
            `Faltan ${rutina.diasRestantes} días`
          )
        }
      />
    </Box>
  );
}
