import type { ReactNode } from "react";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import type { SxProps, Theme } from "@mui/material/styles";

// Recuadro de una sección de pantalla, con su título (opcional) arriba.
export default function Tarjeta({ titulo, children, sx = [] }: { titulo?: ReactNode; children: ReactNode; sx?: SxProps<Theme> }) {
  return (
    <Card sx={[{ mb: 2 }, ...(Array.isArray(sx) ? sx : [sx])]}>
      <CardContent>
        {titulo && (
          <Typography variant="h2" sx={{ mb: 2 }}>
            {titulo}
          </Typography>
        )}
        {children}
      </CardContent>
    </Card>
  );
}
