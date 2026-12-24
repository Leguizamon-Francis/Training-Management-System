import { Link as RouterLink } from "react-router";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { rutinasApi } from "../api/rutinas";
import { useCarga } from "../hooks/useCarga";
import Desplegable from "./Desplegable";
import EnlaceDiscreto from "./EnlaceDiscreto";
import ListaRutinas from "./ListaRutinas";

// Cantidad de rutinas que se ven en la ficha (el resto, en la pantalla de Rutinas).
const CANTIDAD_EN_FICHA = 4;

// Sección "Rutinas" de la ficha del alumno: sus últimas rutinas guardadas.
export default function RutinasFicha({ alumno }: { alumno: { id: number; nombre: string; telefono: string } }) {
  const alumnoId = alumno.id;
  const { datos: rutinas, error } = useCarga(() => rutinasApi.listar(alumnoId), [alumnoId]);

  return (
    <Desplegable titulo="Rutinas">
      {/* "Ver las N rutinas" a la izquierda solo si hay más de las que entran; el botón siempre a la derecha. */}
      <Stack direction="row" sx={{ flexWrap: "wrap", justifyContent: "flex-end", alignItems: "center", gap: 1, mb: 1 }}>
        {rutinas && rutinas.length > CANTIDAD_EN_FICHA && (
          <Stack sx={{ mr: "auto" }}>
            <EnlaceDiscreto a={`/rutinas/${alumnoId}`}>Ver las {rutinas.length} rutinas</EnlaceDiscreto>
          </Stack>
        )}
        <Button variant="contained" component={RouterLink} to={`/rutinas/${alumnoId}?nueva=1`}>
          Nueva rutina
        </Button>
      </Stack>
      {error && <Alert severity="error">{error}</Alert>}
      {rutinas &&
        (rutinas.length === 0 ? (
          <Typography sx={{ color: "text.secondary" }}>Todavía no tiene rutinas.</Typography>
        ) : (
          <ListaRutinas rutinas={rutinas.slice(0, CANTIDAD_EN_FICHA)} alumno={alumno} />
        ))}
    </Desplegable>
  );
}
