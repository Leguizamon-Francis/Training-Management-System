import type { ReactNode } from "react";
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Typography from "@mui/material/Typography";
import { Flecha } from "./Iconos";

interface Props {
  titulo: string;
  children: ReactNode;
}

// Sección de la ficha que arranca cerrada y se abre con un clic (o con Enter/Espacio desde el teclado).
export default function Desplegable({ titulo, children }: Props) {
  return (
    <Accordion>
      <AccordionSummary
        expandIcon={<Flecha hacia="abajo" />}
        sx={{
          px: { xs: 2, sm: 3 },
          py: 0.5,
          borderRadius: "var(--radio)",
          "&:hover": { bgcolor: "var(--color-fondo)" },
          "&.Mui-expanded": { borderBottom: 2, borderColor: "divider", borderRadius: "var(--radio) var(--radio) 0 0" },
          "& .MuiAccordionSummary-expandIconWrapper": { color: "text.secondary" },
          "& .flecha": { m: 0 },
        }}
      >
        <Typography variant="h2" component="h2">
          {titulo}
        </Typography>
      </AccordionSummary>
      <AccordionDetails sx={{ px: { xs: 2, sm: 3 }, pt: 2, pb: 3 }}>{children}</AccordionDetails>
    </Accordion>
  );
}
