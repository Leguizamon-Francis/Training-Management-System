import type { ReactNode } from "react";
import Stack from "@mui/material/Stack";

// Botones de un formulario, en toda la app: abajo a la derecha, primero Cancelar y después Guardar.
export default function AccionesFormulario({ children }: { children: ReactNode }) {
  return (
    <Stack direction="row" sx={{ justifyContent: "flex-end", flexWrap: "wrap", gap: 1 }}>
      {children}
    </Stack>
  );
}
