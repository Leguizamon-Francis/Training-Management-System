import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { ProximaEvaluacion as DatosProximaEvaluacion } from "../api/evaluaciones";
import { textoDiasRestantes, tonoProximaEvaluacion } from "../utils/evaluaciones";
import { formatearFecha } from "../utils/formato";
import Insignia from "./Insignia";

// Línea con la fecha de la próxima reevaluación y cuánto falta (o cuánto hace que venció).
// discreta: más chica y en gris, para pantallas donde el dato principal es otro (ej.: los gráficos).
export default function ProximaEvaluacion({ datos, discreta = false }: { datos: DatosProximaEvaluacion; discreta?: boolean }) {
  return (
    <Stack direction="row" sx={{ flexWrap: "wrap", alignItems: "center", gap: 1, mb: 2 }}>
      <Typography sx={discreta ? { color: "text.secondary", fontSize: "0.9rem" } : undefined}>
        Próxima evaluación: <strong>{formatearFecha(datos.fecha)}</strong>
      </Typography>
      <Insignia tono={tonoProximaEvaluacion(datos)}>{textoDiasRestantes(datos)}</Insignia>
    </Stack>
  );
}
