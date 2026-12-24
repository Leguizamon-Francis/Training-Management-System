import type { ReactNode } from "react";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

// Título a la izquierda y botones a la derecha. Si los botones no entran al lado del título, bajan, pero siguen a la
// derecha (regla de toda la app: los botones nunca quedan sueltos a la izquierda).
export default function EncabezadoPagina({ titulo, children }: { titulo: ReactNode; children?: ReactNode }) {
  return (
    <Stack direction="row" sx={{ flexWrap: "wrap", justifyContent: "flex-end", alignItems: "flex-start", gap: 2, mb: 2 }}>
      <Typography variant="h1" sx={{ mr: "auto" }}>
        {titulo}
      </Typography>
      {children && (
        <Stack direction="row" sx={{ flexWrap: "wrap", justifyContent: "flex-end", gap: 1 }}>
          {children}
        </Stack>
      )}
    </Stack>
  );
}
