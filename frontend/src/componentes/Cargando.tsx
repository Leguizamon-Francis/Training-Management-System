import Alert from "@mui/material/Alert";
import CircularProgress from "@mui/material/CircularProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

// "Cargando…" mientras una pantalla espera sus datos, o el error si falló.
export default function Cargando({ error = "" }: { error?: string }) {
  if (error) {
    return (
      <Alert severity="error" sx={{ mb: 2 }}>
        {error}
      </Alert>
    );
  }
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", mb: 2, color: "text.secondary" }}>
      <CircularProgress size="1.25rem" color="inherit" />
      <Typography>Cargando…</Typography>
    </Stack>
  );
}
