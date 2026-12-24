import { useLocation, useParams } from "react-router";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { alumnosApi } from "../api/alumnos";
import Cargando from "../componentes/Cargando";
import EnlaceDiscreto from "../componentes/EnlaceDiscreto";
import Insignia from "../componentes/Insignia";
import PagosAlumno from "../componentes/PagosAlumno";
import VolverAlumno from "../componentes/VolverAlumno";
import { useCarga } from "../hooks/useCarga";
import { nombreCompleto } from "../utils/alumnos";

// Pagos de un alumno, desde Membresías o el Historial de ingresos: lo mismo que "Membresía" de la ficha, abierto.
export default function PagosDeAlumno() {
  const alumnoId = Number(useParams().id);
  const desdeIngresos = useLocation().state?.desde === "ingresos";
  // Se recarga después de cambios que afectan al alumno (ej.: "Anular deuda" con baja).
  const { datos: alumno, error, recargar } = useCarga(() => alumnosApi.obtener(alumnoId), [alumnoId]);

  if (!alumno) return <Cargando error={error} />;

  return (
    <section>
      <VolverAlumno
        alumno={alumno}
        a={desdeIngresos ? "/membresias/ingresos" : "/membresias"}
        texto={desdeIngresos ? "Historial de ingresos" : "Membresías"}
      />
      {/* Nombre a la izquierda y "Ver ficha" a la derecha (si no entra, baja, pero a la derecha). */}
      <Stack direction="row" sx={{ flexWrap: "wrap", justifyContent: "flex-end", alignItems: "flex-start", gap: 2, mb: 2 }}>
        <Stack sx={{ mr: "auto", gap: 0.5, alignItems: "flex-start" }}>
          <Typography variant="h1">
            {nombreCompleto(alumno)}
          </Typography>
          {!alumno.activo && <Insignia>Inactivo</Insignia>}
        </Stack>
        <EnlaceDiscreto a={`/alumnos/${alumno.id}`}>Ver ficha del alumno</EnlaceDiscreto>
      </Stack>

      <PagosAlumno alumno={alumno} onCambio={recargar} enFicha={false} />
    </section>
  );
}
