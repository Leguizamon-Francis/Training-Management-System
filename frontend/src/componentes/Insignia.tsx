import type { ReactNode } from "react";
import Chip from "@mui/material/Chip";

// ok = verde (al día), aviso = amarillo (por vencer), alerta = rojo (vencida), neutro = gris.
export type Tono = "ok" | "aviso" | "alerta" | "neutro";

const COLORES: Record<Tono, { fondo: string; borde: string; texto: string }> = {
  ok: { fondo: "var(--color-ok-fondo)", borde: "var(--color-ok-borde)", texto: "var(--color-ok)" },
  aviso: { fondo: "var(--color-aviso-fondo)", borde: "var(--color-aviso-borde)", texto: "var(--color-aviso)" },
  alerta: { fondo: "var(--color-error-fondo)", borde: "var(--color-error-borde)", texto: "var(--color-error)" },
  neutro: { fondo: "var(--color-fondo)", borde: "var(--color-borde)", texto: "var(--color-texto-suave)" },
};

// Etiqueta chica de estado ("Activo", "Vencida", "Termina en 3 días").
export default function Insignia({ tono = "neutro", children }: { tono?: Tono; children: ReactNode }) {
  const color = COLORES[tono];
  return (
    <Chip
      label={children}
      size="small"
      variant="outlined"
      sx={{
        height: "auto",
        py: "2px",
        fontSize: "0.85rem",
        bgcolor: color.fondo,
        border: `2px solid ${color.borde}`,
        color: color.texto,
        "& .MuiChip-label": { px: 1, whiteSpace: "normal" },
      }}
    />
  );
}
