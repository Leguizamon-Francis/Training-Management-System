import { Link as RouterLink, useNavigate, useParams } from "react-router";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { alumnosApi } from "../api/alumnos";
import { evaluacionesApi } from "../api/evaluaciones";
import Cargando from "../componentes/Cargando";
import EncabezadoPagina from "../componentes/EncabezadoPagina";
import Tarjeta from "../componentes/Tarjeta";
import Volver from "../componentes/Volver";
import { useCarga } from "../hooks/useCarga";
import { ETIQUETAS_LADO, ETIQUETAS_ORIGEN, formatearNumero } from "../utils/evaluaciones";
import { formatearFecha } from "../utils/formato";
import { useConfirmar } from "../componentes/Confirmar";
import { nombreCompleto } from "../utils/alumnos";

export default function EvaluacionDetalle() {
  const confirmar = useConfirmar();
  const evaluacionId = Number(useParams().evaluacionId);
  const navigate = useNavigate();
  const { datos, error, setError } = useCarga(async () => {
    const evaluacion = await evaluacionesApi.obtener(evaluacionId);
    return { evaluacion, alumno: await alumnosApi.obtener(evaluacion.alumnoId) };
  }, [evaluacionId]);

  if (!datos) return <Cargando error={error} />;

  const { evaluacion, alumno } = datos;

  async function eliminar() {
    const si = await confirmar({
      titulo: `¿Eliminar la evaluación n° ${evaluacion.idEvaluacion}?`,
      mensaje: `Evaluación del ${formatearFecha(evaluacion.fecha)}, con todos sus resultados. No se puede deshacer.`,
      textoConfirmar: "Eliminar",
      peligro: true,
    });
    if (!si) return;
    try {
      await evaluacionesApi.eliminar(evaluacion.id);
      navigate(`/evaluaciones/alumnos/${evaluacion.alumnoId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar");
    }
  }

  return (
    <section>
      <Volver a={`/evaluaciones/alumnos/${alumno.id}`}>
        Evaluaciones de {nombreCompleto(alumno)}
      </Volver>

      <EncabezadoPagina
        titulo={
          <>
            Evaluación n° {evaluacion.idEvaluacion}
            <Typography component="span" sx={{ display: "block", color: "text.secondary", mt: 0.5 }}>
              Fecha: {formatearFecha(evaluacion.fecha)}
            </Typography>
          </>
        }
      >
        <Button variant="outlined" color="error" onClick={eliminar}>
          Eliminar
        </Button>
        <Button variant="contained" component={RouterLink} to={`/evaluaciones/${evaluacion.id}/editar`}>
          Editar
        </Button>
      </EncabezadoPagina>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {evaluacion.observaciones && (
        <Tarjeta titulo="Observaciones">
          <Typography className="texto-largo">{evaluacion.observaciones}</Typography>
        </Tarjeta>
      )}

      <Tarjeta titulo="Resultados">
        <TableContainer>
          <Table className="tabla">
            <TableHead>
              <TableRow>
                <TableCell>Prueba</TableCell>
                <TableCell>Lado</TableCell>
                <TableCell className="numero">Valor</TableCell>
                <TableCell>Origen</TableCell>
                <TableCell>Observación</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {evaluacion.resultados.map((resultado) => (
                <TableRow key={resultado.id}>
                  <TableCell>{resultado.prueba.nombre}</TableCell>
                  <TableCell>{resultado.lado ? ETIQUETAS_LADO[resultado.lado] : "—"}</TableCell>
                  <TableCell className="numero sin-salto">
                    {formatearNumero(resultado.valor)} {resultado.unidad}
                  </TableCell>
                  <TableCell>{ETIQUETAS_ORIGEN[resultado.origen]}</TableCell>
                  <TableCell className="texto-largo">{resultado.observacion ?? ""}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Tarjeta>
    </section>
  );
}
