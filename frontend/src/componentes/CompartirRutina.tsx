import { useState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import Ventana from "./Ventana";
import { rutinasApi } from "../api/rutinas";
import { useSesion } from "./Sesion";
import { mensajeRutinaAlumno, urlRutinaAlumno } from "../utils/rutinas";
import { linkChatWhatsApp } from "../utils/whatsapp";

interface Props {
  rutinaId: number;
  linkAlumno: string | null;
  alumno: { nombre: string; telefono: string } | null; // null = rutina sin alumno: WhatsApp sin número
  onCambio: (linkAlumno: string | null) => void;
  onCerrar: () => void;
}

// Ventana para compartir una rutina con el alumno: crea el link, lo copia o lo manda por WhatsApp, y lo corta.
export default function CompartirRutina({ rutinaId, linkAlumno, alumno, onCambio, onCerrar }: Props) {
  const centroId = useSesion().usuario?.centro?.id;
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const [copiado, setCopiado] = useState(false);
  const [confirmandoCorte, setConfirmandoCorte] = useState(false);

  const url = linkAlumno && centroId ? urlRutinaAlumno(centroId, linkAlumno) : null;
  const mensaje = url ? mensajeRutinaAlumno(alumno?.nombre ?? null, url) : "";
  const whatsapp = alumno?.telefono
    ? linkChatWhatsApp(alumno.telefono, mensaje)
    : `https://wa.me/?text=${encodeURIComponent(mensaje)}`; // sin número: WhatsApp pide elegir el chat

  async function ejecutar(accion: () => Promise<void>) {
    setError("");
    setOcupado(true);
    try {
      await accion();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo completar la acción");
    } finally {
      setOcupado(false);
    }
  }

  const crear = () => ejecutar(async () => onCambio((await rutinasApi.compartir(rutinaId)).linkAlumno));

  const cortar = () =>
    ejecutar(async () => {
      await rutinasApi.dejarDeCompartir(rutinaId);
      setConfirmandoCorte(false);
      onCambio(null);
    });

  async function copiar() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setError("No se pudo copiar: seleccioná el link y copialo a mano.");
    }
  }

  function cerrar() {
    if (!ocupado) onCerrar();
  }

  // Botones de abajo: según haya link o no, y mientras se confirma el corte.
  const acciones = confirmandoCorte ? (
    <>
      <Button variant="outlined" onClick={() => setConfirmandoCorte(false)} disabled={ocupado}>
        Volver
      </Button>
      <Button variant="contained" color="error" onClick={cortar} disabled={ocupado}>
        Dejar de compartir
      </Button>
    </>
  ) : url ? (
    <>
      <Button variant="outlined" onClick={cerrar} disabled={ocupado}>
        Cerrar
      </Button>
      <Button variant="outlined" onClick={copiar}>
        {copiado ? "Copiado" : "Copiar link"}
      </Button>
      <Button variant="contained" href={whatsapp} target="_blank" rel="noopener noreferrer">
        Enviar por WhatsApp
      </Button>
    </>
  ) : (
    <>
      <Button variant="outlined" onClick={cerrar} disabled={ocupado}>
        Cancelar
      </Button>
      <Button variant="contained" onClick={crear} disabled={ocupado}>
        {ocupado ? "Creando…" : "Crear link"}
      </Button>
    </>
  );

  return (
    <Ventana titulo="Link para el alumno" onCerrar={cerrar} acciones={acciones} ancho="32rem">
      <Typography sx={{ mb: 2 }}>
        Con el link, el alumno abre la rutina en el celular, elige el día y la semana, y puede anotar o cambiar lo que
        necesite. Lo que guarda lo ves al abrir la rutina acá.
      </Typography>
      {url && (
        <TextField
          fullWidth
          value={url}
          onFocus={(e) => e.target.select()}
          slotProps={{ htmlInput: { readOnly: true, "aria-label": "Link de la rutina" } }}
        />
      )}
      {/* Debajo del link y a la derecha: así quedan abajo solo los botones para mandarlo. */}
      {url && !confirmandoCorte && (
        <Stack direction="row" sx={{ justifyContent: "flex-end", mt: 0.5 }}>
          <Button size="small" color="error" onClick={() => setConfirmandoCorte(true)} disabled={ocupado}>
            Dejar de compartir
          </Button>
        </Stack>
      )}
      {error && (
        <Alert severity="error" sx={{ mt: 1 }}>
          {error}
        </Alert>
      )}
      {confirmandoCorte && (
        <Typography sx={{ mt: 2, color: "text.primary" }}>
          ¿Dejar de compartir? El link deja de funcionar. Si después la volvés a compartir, sale un link nuevo.
        </Typography>
      )}
    </Ventana>
  );
}
