import type { ReactNode } from "react";
import { Link as RouterLink } from "react-router";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { evaluacionesApi } from "../api/evaluaciones";
import { useCarga } from "../hooks/useCarga";
import { useListaCorta } from "../hooks/useListaCorta";
import { armarGraficos, formatearNumero, nombreConLado } from "../utils/evaluaciones";
import Variacion from "./Variacion";
import { formatearFecha } from "../utils/formato";
import BotonVerTodos from "./BotonVerTodos";
import Cargando from "./Cargando";
import Desplegable from "./Desplegable";
import ProximaEvaluacion from "./ProximaEvaluacion";

// Fecha o "—" en gris, al lado del valor.
function Gris({ children }: { children: ReactNode }) {
  return (
    <Box component="span" sx={{ color: "text.secondary" }}>
      {children}
    </Box>
  );
}

// Resumen de evaluaciones dentro de la ficha: próxima evaluación y último valor de cada prueba
// comparado con la medición anterior. El historial completo está en /evaluaciones/alumnos/:id.
export default function EvaluacionesAlumno({ alumnoId }: { alumnoId: number }) {
  const { datos, error } = useCarga(() => evaluacionesApi.listar(alumnoId), [alumnoId]);

  // Una fila por prueba (y lado); primero las medidas más recientemente.
  const filas = armarGraficos(datos?.evaluaciones ?? [])
    .flatMap((grafico) =>
      grafico.series.map((serie) => ({
        clave: `${grafico.pruebaId}-${serie.lado ?? ""}`,
        nombre: nombreConLado(grafico.nombre, serie.lado),
        unidad: grafico.unidad,
        ultimo: serie.puntos[serie.puntos.length - 1],
        anterior: serie.puntos.at(-2),
      })),
    )
    .sort((a, b) => b.ultimo.fecha.localeCompare(a.ultimo.fecha) || b.ultimo.numero - a.ultimo.numero);
  const lista = useListaCorta(filas, 4);
  const cantidad = datos?.evaluaciones.length ?? 0;

  return (
    <Desplegable titulo="Evaluaciones">
      <Stack direction="row" sx={{ flexWrap: "wrap", justifyContent: "flex-end", gap: 1, mb: 2 }}>
        {cantidad > 0 && (
          <Button variant="outlined" component={RouterLink} to={`/evaluaciones/alumnos/${alumnoId}`}>
            Historial y métricas ({cantidad})
          </Button>
        )}
        <Button variant="contained" component={RouterLink} to={`/evaluaciones/alumnos/${alumnoId}/nueva`}>
          Nueva evaluación
        </Button>
      </Stack>

      {!datos ? (
        <Cargando error={error} />
      ) : (
        <>
          <ProximaEvaluacion datos={datos.proximaEvaluacion} />

          {cantidad === 0 ? (
            <Typography sx={{ color: "text.secondary" }}>Todavía no tiene evaluaciones.</Typography>
          ) : (
            <>
              <TableContainer>
                <Table className="tabla">
                  <TableHead>
                    <TableRow>
                      <TableCell>Prueba</TableCell>
                      <TableCell>Último valor</TableCell>
                      <TableCell>Anterior</TableCell>
                      <TableCell>Variación</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {lista.visibles.map(({ clave, nombre, unidad, ultimo, anterior }) => (
                      <TableRow key={clave}>
                        <TableCell>{nombre}</TableCell>
                        <TableCell className="sin-salto">
                          <strong>
                            {formatearNumero(ultimo.valor)} {unidad}
                          </strong>{" "}
                          <Gris>{formatearFecha(ultimo.fecha)}</Gris>
                        </TableCell>
                        <TableCell className="sin-salto">
                          {anterior ? (
                            <>
                              {formatearNumero(anterior.valor)} <Gris>{formatearFecha(anterior.fecha)}</Gris>
                            </>
                          ) : (
                            <Gris>—</Gris>
                          )}
                        </TableCell>
                        <TableCell className="sin-salto">
                          {anterior ? <Variacion anterior={anterior.valor} actual={ultimo.valor} unidad={unidad} /> : <Gris>—</Gris>}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
              <BotonVerTodos lista={lista} femenino />
            </>
          )}
        </>
      )}
    </Desplegable>
  );
}
