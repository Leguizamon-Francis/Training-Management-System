import { useState, type ReactNode } from "react";
import { Link as RouterLink, useParams } from "react-router";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { alumnosApi } from "../api/alumnos";
import AnotacionesAlumno from "../componentes/AnotacionesAlumno";
import AsistenciasFicha from "../componentes/AsistenciasFicha";
import BotonVerTodos from "../componentes/BotonVerTodos";
import Cargando from "../componentes/Cargando";
import Desplegable from "../componentes/Desplegable";
import EncabezadoPagina from "../componentes/EncabezadoPagina";
import EvaluacionesAlumno from "../componentes/EvaluacionesAlumno";
import PagosAlumno from "../componentes/PagosAlumno";
import ResumenAlumno from "../componentes/ResumenAlumno";
import RutinasFicha from "../componentes/RutinasFicha";
import Volver from "../componentes/Volver";
import { useCarga } from "../hooks/useCarga";
import { useListaCorta } from "../hooks/useListaCorta";
import { ETIQUETAS_CAMPO, formatearValorCambio, nombreCompleto } from "../utils/alumnos";
import { calcularEdad, formatearFecha, formatearFechaHora } from "../utils/formato";
import { useConfirmar } from "../componentes/Confirmar";

// Un dato de la ficha: el título en el color del texto y el valor en gris (regla de toda la app).
function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div>
      <Typography component="dt" sx={{ fontSize: "0.85rem", mb: "2px" }}>
        {etiqueta}
      </Typography>
      <Typography component="dd" sx={{ m: 0, color: "text.secondary", whiteSpace: "pre-line" }}>
        {children || "—"}
      </Typography>
    </div>
  );
}

// Datos en columnas que se acomodan al ancho; los textos largos, uno debajo del otro.
function Datos({ children, textoLargo = false }: { children: ReactNode; textoLargo?: boolean }) {
  return (
    <Box
      component="dl"
      sx={{ display: "grid", gridTemplateColumns: textoLargo ? "1fr" : "repeat(auto-fit, minmax(13.75rem, 1fr))", gap: 2, m: 0 }}
    >
      {children}
    </Box>
  );
}

export default function AlumnoFicha() {
  const confirmar = useConfirmar();
  const idAlumno = Number(useParams().id);
  const { datos, error, setError, recargar } = useCarga(
    () => Promise.all([alumnosApi.obtener(idAlumno), alumnosApi.historial(idAlumno)]),
    [idAlumno],
  );
  const historial = useListaCorta(datos?.[1] ?? [], 4);
  const [procesando, setProcesando] = useState(false);

  if (!datos) {
    return error ? (
      <>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
        <Volver a="/alumnos">Volver a alumnos</Volver>
      </>
    ) : (
      <Cargando />
    );
  }

  const [alumno, cambios] = datos;

  async function alternarEstado() {
    const nombre = `${alumno.nombre} ${alumno.apellido}`;
    const si = await confirmar(
      alumno.activo
        ? {
            titulo: `¿Dar de baja a ${nombre}?`,
            mensaje: "Sus datos se conservan y se puede reactivar cuando quieras.",
            textoConfirmar: "Dar de baja",
            peligro: true,
          }
        : { titulo: `¿Reactivar a ${nombre}?`, textoConfirmar: "Reactivar" },
    );
    if (!si) return;

    setProcesando(true);
    try {
      await alumnosApi.cambiarEstado(alumno.id, !alumno.activo);
      await recargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cambiar el estado");
    } finally {
      setProcesando(false);
    }
  }

  return (
    <section>
      <Volver a="/alumnos">Alumnos</Volver>

      <EncabezadoPagina
        titulo={
          <>
            {nombreCompleto(alumno)}
          </>
        }
      >
        <Button variant="contained" component={RouterLink} to={`/alumnos/${alumno.id}/editar`}>
          Editar
        </Button>
        <Button variant="outlined" onClick={alternarEstado} disabled={procesando}>
          {alumno.activo ? "Dar de baja" : "Reactivar"}
        </Button>
      </EncabezadoPagina>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <ResumenAlumno alumno={alumno} />

      <Desplegable titulo="Datos personales">
        <Datos>
          <Dato etiqueta="DNI">{alumno.dni}</Dato>
          <Dato etiqueta="Fecha de nacimiento">
            {formatearFecha(alumno.fechaNacimiento)} ({calcularEdad(alumno.fechaNacimiento)} años)
          </Dato>
          <Dato etiqueta="Teléfono">{alumno.telefono}</Dato>
          <Dato etiqueta="Email">{alumno.email}</Dato>
          <Dato etiqueta="Profesión">{alumno.profesion}</Dato>
          <Dato etiqueta="Alta en el sistema">{formatearFecha(alumno.creadoEn)}</Dato>
          <Dato etiqueta="Perfil">{alumno.perfil.nombre}</Dato>
          <Dato etiqueta="Detalle del perfil">{alumno.detallePerfil}</Dato>
        </Datos>
      </Desplegable>

      <Desplegable titulo="Antecedentes y salud">
        <Datos textoLargo>
          <Dato etiqueta="Lesiones">{alumno.lesiones}</Dato>
          <Dato etiqueta="Molestias/contracturas">{alumno.molestias}</Dato>
          <Dato etiqueta="Actividad laboral">{alumno.actividadLaboral}</Dato>
          <Dato etiqueta="Otros datos">{alumno.otrosDatos}</Dato>
        </Datos>
      </Desplegable>

      <AnotacionesAlumno alumnoId={alumno.id} />

      <EvaluacionesAlumno alumnoId={alumno.id} />

      <RutinasFicha alumno={alumno} />

      <AsistenciasFicha alumnoId={alumno.id} />

      <PagosAlumno alumno={alumno} onCambio={recargar} />

      <Desplegable titulo="Historial de cambios">
        {cambios.length === 0 ? (
          <Typography sx={{ color: "text.secondary" }}>Sin cambios registrados desde el alta.</Typography>
        ) : (
          <>
            <TableContainer>
              <Table className="tabla">
                <TableHead>
                  <TableRow>
                    <TableCell>Fecha</TableCell>
                    <TableCell>Campo</TableCell>
                    <TableCell>Antes</TableCell>
                    <TableCell>Después</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {historial.visibles.map((cambio) => (
                    <TableRow key={cambio.id} hover>
                      <TableCell className="sin-salto">{formatearFechaHora(cambio.fecha)}</TableCell>
                      <TableCell>{ETIQUETAS_CAMPO[cambio.campo] ?? cambio.campo}</TableCell>
                      <TableCell sx={{ whiteSpace: "pre-line" }}>{formatearValorCambio(cambio.campo, cambio.valorAnterior)}</TableCell>
                      <TableCell sx={{ whiteSpace: "pre-line" }}>{formatearValorCambio(cambio.campo, cambio.valorNuevo)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <BotonVerTodos lista={historial} />
          </>
        )}
      </Desplegable>
    </section>
  );
}
