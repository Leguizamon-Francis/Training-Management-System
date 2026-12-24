import { Link as RouterLink, useParams } from "react-router";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { alumnosApi } from "../api/alumnos";
import { evaluacionesApi } from "../api/evaluaciones";
import BotonVerTodos from "../componentes/BotonVerTodos";
import Cargando from "../componentes/Cargando";
import EnlaceDiscreto from "../componentes/EnlaceDiscreto";
import GraficoEvolucion from "../componentes/GraficoEvolucion";
import ProximaEvaluacion from "../componentes/ProximaEvaluacion";
import Tarjeta from "../componentes/Tarjeta";
import VolverAlumno from "../componentes/VolverAlumno";
import { useCarga } from "../hooks/useCarga";
import { useListaCorta } from "../hooks/useListaCorta";
import { armarGraficos } from "../utils/evaluaciones";
import { formatearFecha } from "../utils/formato";
import { nombreCompleto } from "../utils/alumnos";

// Evaluaciones de un alumno: gráficos de evolución por prueba y lista de evaluaciones realizadas.
export default function AlumnoEvaluaciones() {
  const alumnoId = Number(useParams().id);
  const { datos, error } = useCarga(
    () => Promise.all([alumnosApi.obtener(alumnoId), evaluacionesApi.listar(alumnoId)]),
    [alumnoId],
  );
  // La lista viene de la más reciente a la más vieja.
  const lista = useListaCorta(datos?.[1].evaluaciones ?? [], 4);

  if (!datos) return <Cargando error={error} />;

  const [alumno, { evaluaciones, proximaEvaluacion }] = datos;

  return (
    <section>
      <VolverAlumno alumno={alumno} a="/evaluaciones" texto="Evaluaciones" />

      {/* Nombre y "Ver ficha" a la izquierda; los botones a la derecha (si no entran, bajan, pero a la derecha). */}
      <Stack direction="row" sx={{ flexWrap: "wrap", justifyContent: "flex-end", alignItems: "flex-start", gap: 2, mb: 1 }}>
        <Stack sx={{ mr: "auto", alignItems: "flex-start" }}>
          <Typography variant="h1">
            {nombreCompleto(alumno)}
          </Typography>
          <EnlaceDiscreto a={`/alumnos/${alumnoId}`}>Ver ficha del alumno</EnlaceDiscreto>
        </Stack>
        <Stack direction="row" sx={{ flexWrap: "wrap", justifyContent: "flex-end", gap: 1 }}>
          {evaluaciones.length > 0 && (
            <Button variant="outlined" href={evaluacionesApi.urlReporte(alumnoId)} data-no-en-demo>
              Generar reporte
            </Button>
          )}
          <Button variant="contained" component={RouterLink} to={`/evaluaciones/alumnos/${alumnoId}/nueva`}>
            Nueva evaluación
          </Button>
        </Stack>
      </Stack>

      <ProximaEvaluacion datos={proximaEvaluacion} discreta />

      {evaluaciones.length === 0 ? (
        <Typography sx={{ color: "text.secondary" }}>Todavía no tiene evaluaciones.</Typography>
      ) : (
        <>
          {/* "Evolución" con la ayuda de los gráficos en la misma línea, a la derecha. */}
          <Stack direction="row" sx={{ flexWrap: "wrap", justifyContent: "space-between", alignItems: "baseline", gap: "0.25rem 1rem", mb: 2 }}>
            <Typography variant="h2" sx={{ fontSize: "1.5rem" }}>
              Evolución
            </Typography>
            <Typography sx={{ color: "text.secondary", fontSize: "0.9rem" }}>
              <span className="solo-mouse">Pasá el mouse sobre un punto para ver su fecha y valor.</span>
              <span className="solo-tactil">Tocá un punto para ver su fecha y valor.</span>
            </Typography>
          </Stack>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(23.75rem, 100%), 1fr))",
              gap: 2,
              mb: 2,
            }}
          >
            {armarGraficos(evaluaciones).map((grafico) => (
              <GraficoEvolucion key={grafico.pruebaId} datos={grafico} />
            ))}
          </Box>

          <Tarjeta titulo="Evaluaciones realizadas">
            <TableContainer>
              <Table className="tabla">
                <TableHead>
                  <TableRow>
                    <TableCell>N°</TableCell>
                    <TableCell>Fecha</TableCell>
                    <TableCell>Observaciones</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {lista.visibles.map((evaluacion) => (
                    <TableRow key={evaluacion.id} hover>
                      <TableCell className="sin-salto">
                        <Link component={RouterLink} to={`/evaluaciones/${evaluacion.id}`} className="enlace-fila">
                          Evaluación {evaluacion.idEvaluacion}
                        </Link>
                      </TableCell>
                      <TableCell className="sin-salto">{formatearFecha(evaluacion.fecha)}</TableCell>
                      <TableCell className="texto-recortado">
                        {evaluacion.observaciones ?? (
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
            <BotonVerTodos lista={lista} femenino />
          </Tarjeta>
        </>
      )}
    </section>
  );
}
