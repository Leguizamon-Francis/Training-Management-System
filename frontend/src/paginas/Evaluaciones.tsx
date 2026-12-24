import { useState } from "react";
import { Link as RouterLink, useSearchParams } from "react-router";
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
import { evaluacionesApi } from "../api/evaluaciones";
import BotonVerTodos from "../componentes/BotonVerTodos";
import Cargando from "../componentes/Cargando";
import Insignia from "../componentes/Insignia";
import PieLista from "../componentes/PieLista";
import { useCarga } from "../hooks/useCarga";
import { ALUMNOS_POR_LISTA, useListaCorta } from "../hooks/useListaCorta";
import { textoDiasRestantes, tonoProximaEvaluacion } from "../utils/evaluaciones";
import { coincideBusqueda, formatearFecha } from "../utils/formato";
import { nombreCompleto } from "../utils/alumnos";

// Lista de alumnos activos con el estado de sus evaluaciones.
// Con ?nueva=1 (botón "Nueva evaluación"), al elegir el alumno se abre el formulario.
export default function Evaluaciones() {
  const { datos: alumnos, error } = useCarga(() => evaluacionesApi.resumenAlumnos(), []);
  const [buscar, setBuscar] = useState("");
  const nueva = useSearchParams()[0].has("nueva");

  const visibles = alumnos?.filter((a) => coincideBusqueda(`${a.nombre} ${a.apellido}`, buscar)) ?? [];

  const lista = useListaCorta(visibles, ALUMNOS_POR_LISTA);

  return (
    <section>
      <Typography variant="h1" sx={{ mb: 1 }}>
        {nueva ? "Nueva evaluación" : "Evaluaciones"}
      </Typography>
      <Typography sx={{ color: "text.secondary", mb: 2 }}>
        {nueva ? "Seleccioná el alumno al que vas a evaluar." : "Seleccioná un alumno para ver la evolución de sus evaluaciones."}
      </Typography>

      <TextField
        type="search"
        placeholder="Buscar alumno"
        value={buscar}
        onChange={(e) => setBuscar(e.target.value)}
        slotProps={{ htmlInput: { "aria-label": "Buscar alumno" } }}
        sx={{ width: "100%", maxWidth: "26.25rem", mb: 2 }}
      />

      {alumnos === null ? (
        <Cargando error={error} />
      ) : visibles.length === 0 ? (
        <Typography sx={{ color: "text.secondary", mb: 2 }}>No hay alumnos que coincidan.</Typography>
      ) : (
        <>
          <TableContainer>
            <Table className="tabla">
              <TableHead>
                <TableRow>
                  <TableCell>Alumno</TableCell>
                  <TableCell>Perfil</TableCell>
                  <TableCell className="numero">Evaluaciones</TableCell>
                  <TableCell>Última</TableCell>
                  <TableCell>Próxima</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {lista.visibles.map((alumno) => (
                  <TableRow key={alumno.id} hover>
                    <TableCell>
                      <Link
                        component={RouterLink}
                        to={`/evaluaciones/alumnos/${alumno.id}${nueva ? "/nueva" : ""}`}
                        className="enlace-fila"
                      >
                        {nombreCompleto(alumno)}
                      </Link>
                    </TableCell>
                    <TableCell>{alumno.perfil.nombre}</TableCell>
                    <TableCell className="numero">{alumno.cantidad}</TableCell>
                    <TableCell className="sin-salto">
                      {alumno.ultimaEvaluacion ? (
                        formatearFecha(alumno.ultimaEvaluacion)
                      ) : (
                        <Box component="span" sx={{ color: "text.secondary" }}>
                          —
                        </Box>
                      )}
                    </TableCell>
                    <TableCell>
                      {/* Fecha y la insignia al lado; si no entran, la insignia baja. */}
                      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
                        <span className="sin-salto">{formatearFecha(alumno.proximaEvaluacion.fecha)}</span>
                        <Insignia tono={tonoProximaEvaluacion(alumno.proximaEvaluacion)}>
                          {textoDiasRestantes(alumno.proximaEvaluacion)}
                        </Insignia>
                      </Box>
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
        {nueva ? (
          // Sin confirmación: todavía no se cargó nada.
          <Button variant="outlined" component={RouterLink} to="/evaluaciones">
            Cancelar
          </Button>
        ) : (
          <>
            <Button variant="outlined" component={RouterLink} to="/evaluaciones/configuracion">
              Configurar evaluaciones
            </Button>
            <Button variant="contained" component={RouterLink} to="/evaluaciones?nueva=1">
              Nueva evaluación
            </Button>
          </>
        )}
      </PieLista>
    </section>
  );
}
