import type { ReactNode } from "react";
import Button from "@mui/material/Button";
import Box from "@mui/material/Box";
import { IconoMensaje } from "./Iconos";

interface Props {
  href: string; // link wa.me
  children: ReactNode;
  ayuda?: string; // aria-label, cuando el texto se esconde
  soloIconoEnCelular?: boolean; // en una tabla: en el celular queda solo el ícono
}

// Botón para escribirle al alumno por WhatsApp. Con borde y sin relleno: el botón que más resalta en cada pantalla
// tiene que ser la acción principal. En la demo no hace nada (data-no-en-demo, ver Layout).
export default function BotonWhatsApp({ href, children, ayuda, soloIconoEnCelular = false }: Props) {
  return (
    <Button
      data-no-en-demo
      variant="outlined"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={ayuda}
      size="small"
      startIcon={<IconoMensaje />}
      sx={{
        color: "var(--color-whatsapp)",
        borderColor: "var(--color-whatsapp)",
        bgcolor: "background.paper",
        whiteSpace: "nowrap",
        "&:hover": { borderColor: "var(--color-whatsapp)", bgcolor: "var(--color-ok-fondo)" },
        "& .icono": { width: "1.125rem", height: "1.125rem" },
        ...(soloIconoEnCelular && { "& .MuiButton-startIcon": { mr: { xs: 0, md: 1 } } }),
      }}
    >
      {soloIconoEnCelular ? <Box component="span" sx={{ display: { xs: "none", md: "inline" } }}>{children}</Box> : children}
    </Button>
  );
}
