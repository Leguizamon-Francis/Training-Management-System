import { useId, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { direccionReproductor, videoDeYoutube } from "../utils/youtube";

// Botón "Ver video" de un ejercicio en la rutina del alumno. Abre una ventana con el video de YouTube adentro de la
// página: el alumno lo mira las veces que quiera y al cerrarla sigue en la rutina, en el mismo lugar.
// Si el link no es de YouTube no hay botón: se avisa, para que se lo pida al profesor.
export default function VideoEjercicio({ link, ejercicio }: { link: string; ejercicio: string }) {
  const [abierto, setAbierto] = useState(false);
  const idTitulo = useId();
  const video = videoDeYoutube(link);

  if (!link.trim()) return null;
  if (!video) {
    return (
      <Typography sx={{ color: "text.secondary", fontSize: "0.9rem" }}>El link del video no es de YouTube: pedile a tu profesor que lo revise.</Typography>
    );
  }

  const titulo = ejercicio.trim() || "Video del ejercicio";

  return (
    <>
      <Button
        variant="outlined"
        fullWidth
        onClick={() => setAbierto(true)}
        startIcon={
          <svg viewBox="0 0 24 24" aria-hidden="true" style={{ width: "1.1em", height: "1.1em" }}>
            <path d="M8 5.5v13l11-6.5z" fill="currentColor" />
          </svg>
        }
      >
        Ver video
      </Button>
      {/* Al cerrar, la ventana se saca de la página y con ella el reproductor: el video se detiene. */}
      {abierto && (
        <Dialog
          open
          onClose={() => setAbierto(false)}
          aria-labelledby={idTitulo}
          slotProps={{
            paper: {
              sx: {
                // El ancho también depende del alto de la pantalla: con el celular acostado, el video (16:9) más el
                // título tienen que entrar sin deslizar.
                width: "min(56rem, calc(100% - 2rem), calc((100dvh - 9rem) * 16 / 9))",
                maxWidth: "none",
                maxHeight: "calc(100dvh - 1.5rem)",
                m: 0,
                p: 2,
                border: 2,
                borderColor: "divider",
                borderRadius: "var(--radio)",
                boxShadow: "var(--sombra-alta)",
              },
            },
          }}
        >
          <Stack direction="row" sx={{ alignItems: "flex-start", justifyContent: "space-between", gap: 1.5, mb: 1.5 }}>
            <Typography id={idTitulo} variant="h2" component="h2" sx={{ overflowWrap: "anywhere" }}>
              {titulo}
            </Typography>
            <Button variant="outlined" onClick={() => setAbierto(false)} autoFocus sx={{ flexShrink: 0 }}>
              Cerrar ✕
            </Button>
          </Stack>
          <Box sx={{ aspectRatio: "16 / 9", borderRadius: "var(--radio)", overflow: "hidden" }}>
            <iframe
              src={direccionReproductor(video)}
              title={titulo}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              // YouTube no reproduce si no sabe desde qué sitio se lo muestra (la página no manda esa información).
              referrerPolicy="strict-origin-when-cross-origin"
              style={{ display: "block", width: "100%", height: "100%", border: 0 }}
            />
          </Box>
        </Dialog>
      )}
    </>
  );
}
