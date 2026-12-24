import { useState } from "react";
import { Link as RouterLink } from "react-router";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Link from "@mui/material/Link";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { asistenciasApi } from "../api/asistencias";
import BotonVerTodos from "../componentes/BotonVerTodos";
import Cargando from "../componentes/Cargando";
import ListaNombres from "../componentes/ListaNombres";
import PieLista from "../componentes/PieLista";
import Tarjeta from "../componentes/Tarjeta";
import TarjetaIndicador from "../componentes/TarjetaIndicador";
import { useCarga } from "../hooks/useCarga";
import { ALUMNOS_POR_LISTA, useListaCorta } from "../hooks/useListaCorta";
import { coincideBusqueda, formatearFecha, hoyComoTexto, nombreDelMes } from "../utils/formato";
import { nombreCompleto } from "../utils/alumnos";

// Cuántos alumnos muestra "Alumnos con más asistencias".
const CANTIDAD_MAS_ASISTENCIAS = 3;

// El nombre del mes con mayúscula ("Diciembre de 2026").
function mesConMayuscula(mes: string) {
  const texto = nombreDelMes(mes);
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// Reportes de asistencia del mes en curso y lista de alumnos: al entrar a uno se ve su historial.
export default function Asistencias() {
  const mes = hoyComoTexto().slice(0, 7);
  const [buscar, setBuscar] = useState("");
  const [abierto, setAbierto] = useState<"hoy" | "masAsistencias" | null>(null); // un cuadro abierto a la vez
  const { datos: resumen, error } = useCarga(() => asistenciasApi.resumen(mes), [mes]);
  const { datos: vinieronHoy } = useCarga(
    () => asistenciasApi.dia(hoyComoTexto()).then((alumnos) => alumnos.filter((alumno) => alumno.presente)),
    [],
  );

  const visibles = resumen?.alumnos.filter((a) => coincideBusqueda(`${a.nombre} ${a.apellido}`, buscar)) ?? [];

  const lista = useListaCorta(visibles, ALUMNOS_POR_LISTA);
  // El resumen ya viene ordenado de más a menos asistencias en el mes.
  const masAsistencias = resumen?.alumnos.filter((alumno) => alumno.cantidad > 0).slice(0, CANTIDAD_MAS_ASISTENCIAS) ?? [];

  const alternar = (cuadro: "hoy" | "masAsistencias") => setAbierto(abierto === cuadro ? null : cuadro);

  return (
    <section>
      <Typography variant="h1">Asistencias</Typography>
      <Typography sx={{ color: "text.secondary", mb: 2 }}>{mesConMayuscula(mes)}</Typography>

      {!resumen ? (
        <Cargando error={error} />
      ) : (
        <>
          {/* Dos cuadros que abren su lista debajo. En el celular, uno debajo del otro: de a dos no entran los nombres largos. */}
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" }, gap: 1.5, mb: 2, maxWidth: "40rem" }}>
            <TarjetaIndicador
              etiqueta="Asistencias de hoy"
              valor={vinieronHoy?.length ?? "…"}
              activo={abierto === "hoy"}
              onClick={() => alternar("hoy")}
            />
            {/* El ranking es del mes en curso; el cuadro muestra al primero. */}
            <TarjetaIndicador
              etiqueta="Alumnos con más asistencias"
              activo={abierto === "masAsistencias"}
              onClick={() => alternar("masAsistencias")}
            >
              <Typography component="strong" sx={{ mt: "auto", fontSize: "1.1rem", fontWeight: 700, lineHeight: 1.3 }}>
                {masAsistencias[0] ? `${masAsistencias[0].apellido}, ${masAsistencias[0].nombre}` : "—"}
              </Typography>
            </TarjetaIndicador>
          </Box>

          {abierto === "masAsistencias" && (
            <Tarjeta titulo={`Más asistencias en ${nombreDelMes(mes)}`}>
              {masAsistencias.length === 0 ? (
                <Typography sx={{ color: "text.secondary" }}>Todavía no hay asistencias en este mes.</Typography>
              ) : (
                <ListaNombres
                  filas={masAsistencias.map((alumno) => ({
                    clave: alumno.id,
                    a: `/asistencias/${alumno.id}`,
                    nombre: `${nombreCompleto(alumno)}`,
                    detalle: `${alumno.cantidad} ${alumno.cantidad === 1 ? "asistencia" : "asistencias"}`,
                  }))}
                />
              )}
            </Tarjeta>
          )}

          {abierto === "hoy" && vinieronHoy && (
            <Tarjeta titulo="Vinieron hoy">
              {vinieronHoy.length === 0 ? (
                <Typography sx={{ color: "text.secondary" }}>Todavía no se registró ninguna asistencia hoy.</Typography>
              ) : (
                <ListaNombres
                  filas={vinieronHoy.map((alumno) => ({
                    clave: alumno.id,
                    a: `/asistencias/${alumno.id}`,
                    nombre: `${nombreCompleto(alumno)}`,
                    detalle: null,
                  }))}
                />
              )}
            </Tarjeta>
          )}

          <Tarjeta titulo={`Sin venir hace más de ${resumen.diasAvisoSinVenir} días`}>
            {resumen.sinVenir.length === 0 ? (
              <Typography sx={{ color: "text.secondary" }}>No hay alumnos en esta situación.</Typography>
            ) : (
              <ListaNombres
                filas={resumen.sinVenir.map((alumno) => ({
                  clave: alumno.id,
                  a: `/asistencias/${alumno.id}`,
                  nombre: `${nombreCompleto(alumno)}`,
                  detalle: `Hace ${alumno.diasSinVenir} días (última: ${formatearFecha(alumno.ultimaAsistencia)})`,
                }))}
              />
            )}
          </Tarjeta>

          <TextField
            type="search"
            placeholder="Buscar alumno"
            value={buscar}
            onChange={(e) => setBuscar(e.target.value)}
            slotProps={{ htmlInput: { "aria-label": "Buscar alumno" } }}
            sx={{ width: "100%", maxWidth: "26.25rem", mb: 2 }}
          />

          {visibles.length === 0 ? (
            <Typography sx={{ color: "text.secondary", mb: 2 }}>No hay alumnos que coincidan.</Typography>
          ) : (
            <>
              <TableContainer>
                <Table className="tabla">
                  <TableHead>
                    <TableRow>
                      <TableCell>Alumno</TableCell>
                      <TableCell className="numero">Asistencias del mes</TableCell>
                      <TableCell className="numero">Por semana</TableCell>
                      <TableCell>Última asistencia</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {lista.visibles.map((alumno) => (
                      <TableRow key={alumno.id} hover>
                        <TableCell>
                          <Link component={RouterLink} to={`/asistencias/${alumno.id}`} className="enlace-fila">
                            {nombreCompleto(alumno)}
                          </Link>
                          {!alumno.activo && (
                            <Box component="span" sx={{ color: "text.secondary" }}>
                              {" "}
                              (inactivo)
                            </Box>
                          )}
                        </TableCell>
                        <TableCell className="numero">{alumno.cantidad}</TableCell>
                        <TableCell className="numero">{alumno.promedioSemanal.toLocaleString("es-AR")}</TableCell>
                        <TableCell className="sin-salto">
                          {alumno.ultimaAsistencia ? (
                            formatearFecha(alumno.ultimaAsistencia)
                          ) : (
                            <Box component="span" sx={{ color: "text.secondary" }}>
                              —
                            </Box>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
              <BotonVerTodos lista={lista} textoCerrar="Ver menos" />
            </>
          )}

          <PieLista>
            <Button variant="contained" component={RouterLink} to="/asistencias/registrar">
              Registrar asistencia
            </Button>
          </PieLista>
        </>
      )}
    </section>
  );
}
