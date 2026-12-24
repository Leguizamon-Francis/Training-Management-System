import Alert from "@mui/material/Alert";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { asistenciasApi } from "../api/asistencias";
import { useCarga } from "../hooks/useCarga";
import { formatearFecha } from "../utils/formato";
import Desplegable from "./Desplegable";
import EnlaceDiscreto from "./EnlaceDiscreto";

// Sección "Asistencias" de la ficha del alumno: el resumen; el historial completo está en su pantalla.
export default function AsistenciasFicha({ alumnoId }: { alumnoId: number }) {
  const { datos: historial, error } = useCarga(() => asistenciasApi.historial(alumnoId), [alumnoId]);

  return (
    <Desplegable titulo="Asistencias">
      {error && <Alert severity="error">{error}</Alert>}
      {historial && (
        // El resumen a la izquierda y "Ver historial" a la derecha (si no entra, baja, pero a la derecha).
        <Stack direction="row" sx={{ flexWrap: "wrap", justifyContent: "flex-end", alignItems: "center", gap: "0.25rem 1rem" }}>
          <Typography sx={{ mr: "auto" }}>
            Este mes: {historial.esteMes} · En total: {historial.total}
            {historial.fechas[0] && ` · Última: ${formatearFecha(historial.fechas[0])}`}
          </Typography>
          <EnlaceDiscreto a={`/asistencias/${alumnoId}`}>Ver historial</EnlaceDiscreto>
        </Stack>
      )}
    </Desplegable>
  );
}
