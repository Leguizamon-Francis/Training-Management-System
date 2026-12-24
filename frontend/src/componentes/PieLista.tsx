import type { ReactNode } from "react";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

// Fila debajo de la lista principal de una pantalla: si hay, un texto a la izquierda (ej.: "15 alumnos") y los
// botones a la derecha.
export default function PieLista({ texto, children }: { texto?: ReactNode; children: ReactNode }) {
  return (
    <Stack direction="row" sx={{ flexWrap: "wrap", justifyContent: "flex-end", alignItems: "center", gap: "0.5rem 1rem", mt: 1, mb: 2 }}>
      {texto && <Typography sx={{ mr: "auto", color: "text.secondary" }}>{texto}</Typography>}
      {children}
    </Stack>
  );
}
