import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { rutinasApi } from "../api/rutinas";
import { useCarga } from "../hooks/useCarga";
import { coincideBusqueda } from "../utils/formato";
import Ventana from "./Ventana";
import { nombreCompleto } from "../utils/alumnos";

interface Props {
  alumnoActualId: number | null; // no se ofrece: para ese alumno ya está "Guardar rutina"
  ocupado: boolean;
  onAlumno: (alumno: { id: number; nombre: string; apellido: string }) => void;
  onDescargar: () => void;
  onCerrar: () => void;
}

// Ventana de "Guardar en" del editor de rutinas: guardar la rutina en otro alumno o descargarla sin guardarla.
export default function GuardarEn({ alumnoActualId, ocupado, onAlumno, onDescargar, onCerrar }: Props) {
  const { datos: alumnos, error } = useCarga(() => rutinasApi.alumnos(), []); // alumnos activos
  const [buscar, setBuscar] = useState("");

  const visibles = (alumnos ?? []).filter(
    (a) => a.id !== alumnoActualId && coincideBusqueda(`${a.nombre} ${a.apellido}`, buscar),
  );

  function cerrar() {
    if (!ocupado) onCerrar();
  }

  return (
    <Ventana
      titulo="Guardar en"
      onCerrar={cerrar}
      acciones={
        <>
          <Button variant="outlined" onClick={cerrar} disabled={ocupado}>
            Cancelar
          </Button>
          {/* Baja el PDF tal como está en pantalla, sin guardarlo en el sistema. */}
          <Button variant="outlined" data-no-en-demo onClick={onDescargar} disabled={ocupado}>
            Descargar PDF
          </Button>
        </>
      }
    >
      <Typography sx={{ mb: 2 }}>Elegí el alumno: la rutina se guarda en sus rutinas, con su nombre y su edad en la planilla.</Typography>
      <TextField
        type="search"
        fullWidth
        placeholder="Buscar alumno"
        value={buscar}
        onChange={(e) => setBuscar(e.target.value)}
        slotProps={{ htmlInput: { "aria-label": "Buscar alumno" } }}
      />
      {error && (
        <Alert severity="error" sx={{ mt: 1.5 }}>
          {error}
        </Alert>
      )}
      {/* La lista se desliza: con muchos alumnos, la ventana no pasa del alto de la pantalla. */}
      {alumnos && (
        <Box sx={{ mt: 1.5, maxHeight: "min(18rem, 45vh)", overflowY: "auto", border: 2, borderColor: "divider", borderRadius: "var(--radio)" }}>
          {visibles.length === 0 ? (
            <Typography sx={{ px: 1.5, py: 1.25 }}>No hay alumnos que coincidan.</Typography>
          ) : (
            <List disablePadding>
              {visibles.map((alumno, i) => (
                <ListItemButton
                  key={alumno.id}
                  disabled={ocupado}
                  divider={i < visibles.length - 1}
                  onClick={() => onAlumno(alumno)}
                  sx={{ color: "primary.main" }}
                >
                  {nombreCompleto(alumno)}
                </ListItemButton>
              ))}
            </List>
          )}
        </Box>
      )}
    </Ventana>
  );
}
