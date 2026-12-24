import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import type { Destacado } from "../api/asistencias";
import ListaNombres from "./ListaNombres";
import { nombreCompleto } from "../utils/alumnos";

// Quién tuvo más asistencias en un período (si empatan, todos). null = nadie vino en ese período.
export default function AlumnoDestacado({ periodo, destacado }: { periodo: string; destacado: Destacado | null }) {
  const plural = (destacado?.alumnos.length ?? 1) > 1;

  return (
    <Card sx={{ mb: 2 }}>
      <CardContent>
        <Typography variant="h2" sx={{ mb: 2 }}>
          {plural ? "Alumnos" : "Alumno"} con más asistencias · {periodo}
        </Typography>
        {destacado ? (
          <ListaNombres
            filas={destacado.alumnos.map((alumno) => ({
              clave: alumno.id,
              a: `/asistencias/${alumno.id}`,
              nombre: `${nombreCompleto(alumno)}`,
              detalle: `${destacado.cantidad} ${destacado.cantidad === 1 ? "asistencia" : "asistencias"}`,
            }))}
          />
        ) : (
          <Typography sx={{ color: "text.secondary" }}>Todavía no hay asistencias en este período.</Typography>
        )}
      </CardContent>
    </Card>
  );
}
