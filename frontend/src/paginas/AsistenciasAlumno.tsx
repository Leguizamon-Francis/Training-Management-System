import { useParams } from "react-router";
import Box from "@mui/material/Box";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { alumnosApi } from "../api/alumnos";
import { asistenciasApi } from "../api/asistencias";
import BotonVerTodos from "../componentes/BotonVerTodos";
import Cargando from "../componentes/Cargando";
import EnlaceDiscreto from "../componentes/EnlaceDiscreto";
import Tarjeta from "../componentes/Tarjeta";
import TarjetaIndicador from "../componentes/TarjetaIndicador";
import VolverAlumno from "../componentes/VolverAlumno";
import { useCarga } from "../hooks/useCarga";
import { useListaCorta } from "../hooks/useListaCorta";
import { formatearFecha } from "../utils/formato";
import { nombreCompleto } from "../utils/alumnos";

// "Martes" (con mayúscula).
function diaDeLaSemana(fecha: string) {
  const dia = new Date(`${fecha}T12:00:00`).toLocaleDateString("es-AR", { weekday: "long" });
  return dia.charAt(0).toUpperCase() + dia.slice(1);
}

export default function AsistenciasAlumno() {
  const alumnoId = Number(useParams().alumnoId);
  const { datos, error } = useCarga(
    () => Promise.all([alumnosApi.obtener(alumnoId), asistenciasApi.historial(alumnoId)]),
    [alumnoId],
  );
  const lista = useListaCorta(datos?.[1].fechas ?? [], 10);

  if (!datos) return <Cargando error={error} />;

  const [alumno, historial] = datos;

  return (
    <section>
      <VolverAlumno alumno={alumno} a="/asistencias" texto="Asistencias" />

      <Stack sx={{ alignItems: "flex-start", mb: 2 }}>
        <Typography variant="h1">
          {nombreCompleto(alumno)}
        </Typography>
        <EnlaceDiscreto a={`/alumnos/${alumno.id}`}>Ver ficha del alumno</EnlaceDiscreto>
      </Stack>

      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 1.5, mb: 2, maxWidth: "40rem" }}>
        <TarjetaIndicador etiqueta="Este mes" valor={historial.esteMes} />
        <TarjetaIndicador etiqueta="En total" valor={historial.total} />
      </Box>

      <Tarjeta titulo="Historial">
        {historial.fechas.length === 0 ? (
          <Typography sx={{ color: "text.secondary" }}>Todavía no tiene asistencias registradas.</Typography>
        ) : (
          <>
            <List disablePadding>
              {lista.visibles.map((fecha) => (
                <ListItem
                  key={fecha}
                  disableGutters
                  sx={{ justifyContent: "space-between", gap: 2, py: 1.25, borderTop: 2, borderColor: "divider" }}
                >
                  <span>{formatearFecha(fecha)}</span>
                  <Typography component="span" sx={{ color: "text.secondary" }}>
                    {diaDeLaSemana(fecha)}
                  </Typography>
                </ListItem>
              ))}
            </List>
            <BotonVerTodos lista={lista} femenino />
          </>
        )}
      </Tarjeta>
    </section>
  );
}
