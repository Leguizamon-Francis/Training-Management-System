import { useId, type ReactNode } from "react";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";

interface Props {
  titulo: ReactNode;
  children?: ReactNode;
  acciones: ReactNode; // botones de abajo, a la derecha (el principal, último)
  onCerrar: () => void; // Esc o tocar fuera de la ventana
  ancho?: string; // en la compu (por defecto 28rem)
}

// Ventana de la app (confirmaciones, compartir una rutina, "Guardar en"…): tapa el resto de la pantalla y el foco queda
// adentro. En el celular se apoya abajo, a todo el ancho, cerca del pulgar, con los botones repartidos en el ancho
// (si no entran en un renglón, bajan y ocupan el ancho).
export default function Ventana({ titulo, children, acciones, onCerrar, ancho = "28rem" }: Props) {
  const idTitulo = useId();
  return (
    <Dialog
      open
      onClose={onCerrar}
      aria-labelledby={idTitulo}
      slotProps={{
        container: { sx: { alignItems: { xs: "flex-end", md: "center" } } },
        paper: {
          sx: {
            width: { xs: "calc(100% - 1.5rem)", md: `min(${ancho}, calc(100% - 2rem))` },
            m: { xs: "0.75rem", md: 2 },
            mb: { xs: "calc(0.75rem + env(safe-area-inset-bottom))", md: 2 },
            border: 2,
            borderColor: "divider",
            borderRadius: "var(--radio)",
            boxShadow: "var(--sombra-alta)",
          },
        },
      }}
    >
      <DialogTitle id={idTitulo} variant="h2" component="h2" sx={{ fontSize: "1.15rem", px: 2.5, pt: 2.5, pb: 1 }}>
        {titulo}
      </DialogTitle>
      {children && <DialogContent sx={{ px: 2.5, pb: 1, color: "text.secondary" }}>{children}</DialogContent>}
      <DialogActions sx={{ px: 2.5, pb: 2.5, pt: 1.5, flexWrap: "wrap", gap: 1, "& > :not(style) ~ :not(style)": { ml: 0 }, "& > *": { flex: { xs: "1 1 8rem", md: "none" } } }}>
        {acciones}
      </DialogActions>
    </Dialog>
  );
}
