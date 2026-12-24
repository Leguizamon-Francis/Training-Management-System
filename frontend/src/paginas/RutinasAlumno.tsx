import { useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { alumnosApi } from "../api/alumnos";
import { rutinasApi, type Rutina } from "../api/rutinas";
import AccionesFormulario from "../componentes/AccionesFormulario";
import Cargando from "../componentes/Cargando";
import EnlaceDiscreto from "../componentes/EnlaceDiscreto";
import ListaRutinas from "../componentes/ListaRutinas";
import OpcionesModelo from "../componentes/OpcionesModelo";
import Tarjeta from "../componentes/Tarjeta";
import VolverAlumno from "../componentes/VolverAlumno";
import { useCarga } from "../hooks/useCarga";
import { formatearFechaHora } from "../utils/formato";
import { useConfirmar } from "../componentes/Confirmar";
import { nombreCompleto } from "../utils/alumnos";

export default function RutinasAlumno() {
  const confirmar = useConfirmar();
  const alumnoId = Number(useParams().alumnoId);
  const navigate = useNavigate();
  const { datos, error, setError, recargar } = useCarga(
    () => Promise.all([alumnosApi.obtener(alumnoId), rutinasApi.listar(alumnoId)]),
    [alumnoId],
  );
  const [busqueda] = useSearchParams();
  const [eligiendoTipo, setEligiendoTipo] = useState(busqueda.has("nueva"));
  // Con "Nueva rutina" de Inicio, todo el recorrido vuelve a Inicio.
  const origen = useLocation().state;
  const desdeInicio = origen?.desde === "inicio";

  async function eliminar(rutina: Rutina) {
    const fecha = formatearFechaHora(rutina.creadoEn).slice(0, 10);
    const si = await confirmar({
      titulo: "¿Eliminar la rutina?",
      mensaje: `Rutina creada el ${fecha}. No se puede deshacer.`,
      textoConfirmar: "Eliminar",
      peligro: true,
    });
    if (!si) return;
    try {
      await rutinasApi.eliminar(rutina.id);
      await recargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar la rutina");
    }
  }

  if (!datos) return <Cargando error={error} />;

  const [alumno, rutinas] = datos;

  return (
    <section>
      <VolverAlumno alumno={alumno} a={desdeInicio ? "/" : "/rutinas"} texto={desdeInicio ? "Inicio" : "Rutinas"} />

      {/* Nombre y "Ver ficha" a la izquierda; "Nueva rutina" a la derecha (si no entra, baja, pero a la derecha). */}
      <Stack direction="row" sx={{ flexWrap: "wrap", justifyContent: "flex-end", alignItems: "flex-start", gap: 2, mb: 2 }}>
        <Stack sx={{ mr: "auto", alignItems: "flex-start" }}>
          <Typography variant="h1">
            {nombreCompleto(alumno)}
          </Typography>
          <EnlaceDiscreto a={`/alumnos/${alumno.id}`}>Ver ficha del alumno</EnlaceDiscreto>
        </Stack>
        {!eligiendoTipo && (
          <Button variant="contained" onClick={() => setEligiendoTipo(true)}>
            Nueva rutina
          </Button>
        )}
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Al crear una rutina se elige el modelo y se abre su planilla */}
      {eligiendoTipo && (
        <Tarjeta titulo="Elegí el modelo de rutina">
          <OpcionesModelo onElegir={(tipo) => navigate(`/rutinas/${alumno.id}/nueva?tipo=${tipo}`, { state: origen })} />
          <AccionesFormulario>
            <Button variant="outlined" onClick={() => setEligiendoTipo(false)}>
              Cancelar
            </Button>
          </AccionesFormulario>
        </Tarjeta>
      )}

      <Tarjeta titulo="Rutinas">
        {rutinas.length === 0 ? (
          <Typography sx={{ color: "text.secondary" }}>Todavía no tiene rutinas.</Typography>
        ) : (
          <ListaRutinas rutinas={rutinas} alumno={alumno} onEliminar={eliminar} />
        )}
      </Tarjeta>
    </section>
  );
}
