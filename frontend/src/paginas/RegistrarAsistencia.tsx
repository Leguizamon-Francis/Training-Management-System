import { useState } from "react";
import { useLocation } from "react-router";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { asistenciasApi, type AlumnoDelDia } from "../api/asistencias";
import CampoFecha from "../componentes/CampoFecha";
import Cargando from "../componentes/Cargando";
import Insignia from "../componentes/Insignia";
import Volver from "../componentes/Volver";
import { useCarga } from "../hooks/useCarga";
import { coincideBusqueda, hoyComoTexto } from "../utils/formato";
import { nombreCompleto } from "../utils/alumnos";

// Un clic en el alumno registra la asistencia; otro clic la quita, por si se tocó el nombre equivocado.
export default function RegistrarAsistencia() {
  // Se vuelve a la pantalla de la que se vino: Inicio o Asistencias.
  const desdeInicio = useLocation().state?.desde === "inicio";
  const [fecha, setFecha] = useState(hoyComoTexto());
  const [buscar, setBuscar] = useState("");
  const [guardando, setGuardando] = useState<number | null>(null);
  const { datos: alumnos, error, setError, recargar } = useCarga(() => asistenciasApi.dia(fecha), [fecha]);

  async function alternar(alumno: AlumnoDelDia) {
    setGuardando(alumno.id);
    try {
      if (alumno.presente) await asistenciasApi.quitar(alumno.id, fecha);
      else await asistenciasApi.registrar(alumno.id, fecha);
      await recargar();
      setBuscar(""); // la lista vuelve a estar completa para buscar al siguiente
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar la asistencia");
    } finally {
      setGuardando(null);
    }
  }

  if (!alumnos) return <Cargando error={error} />;

  const visibles = alumnos.filter((a) => coincideBusqueda(`${a.nombre} ${a.apellido}`, buscar));
  const presentes = alumnos.filter((a) => a.presente).length;

  return (
    <section>
      {desdeInicio ? <Volver a="/">Inicio</Volver> : <Volver a="/asistencias">Asistencias</Volver>}

      <Typography variant="h1">Registrar asistencia</Typography>
      <Typography sx={{ color: "text.secondary", mb: 2 }}>
        Tocá un alumno para registrarlo. {presentes} {presentes === 1 ? "presente" : "presentes"} en esta fecha.
      </Typography>

      {/* Buscador y fecha en una fila; en el celular, uno debajo del otro. */}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "minmax(0, 1fr) 12rem" }, gap: 1, mb: 2 }}>
        <TextField
          type="search"
          placeholder="Buscar alumno"
          value={buscar}
          onChange={(e) => setBuscar(e.target.value)}
          slotProps={{ htmlInput: { "aria-label": "Buscar alumno" } }}
        />
        {/* Solo cambia la lista con una fecha completa y válida (mientras se escribe, sigue la anterior). */}
        <CampoFecha etiqueta="Fecha" valor={fecha} max={hoyComoTexto()} onCambio={(nueva) => /^\d{4}-\d{2}-\d{2}$/.test(nueva) && setFecha(nueva)} />
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {visibles.length === 0 ? (
        <Typography sx={{ color: "text.secondary" }}>No hay alumnos que coincidan.</Typography>
      ) : (
        <List disablePadding sx={{ display: "grid", gap: 1 }}>
          {visibles.map((alumno) => (
            <ListItemButton
              key={alumno.id}
              aria-pressed={alumno.presente}
              disabled={guardando !== null}
              onClick={() => alternar(alumno)}
              sx={{
                justifyContent: "space-between",
                gap: 2,
                py: 1.5,
                px: 2,
                border: 2,
                borderColor: alumno.presente ? "primary.main" : "divider",
                borderRadius: "var(--radio)",
                bgcolor: alumno.presente ? "var(--color-primario-suave)" : "background.paper",
                transition: "border-color 0.15s, background-color 0.15s",
                "&:hover": { borderColor: "primary.main", bgcolor: alumno.presente ? "var(--color-primario-suave)" : "background.paper" },
                // Mientras se guarda otro, la lista no se aclara entera (solo no se puede tocar).
                "&.Mui-disabled": { opacity: 1 },
              }}
            >
              <span>
                {nombreCompleto(alumno)}
              </span>
              {alumno.presente && <Insignia tono="ok">Presente</Insignia>}
            </ListItemButton>
          ))}
        </List>
      )}
    </section>
  );
}
