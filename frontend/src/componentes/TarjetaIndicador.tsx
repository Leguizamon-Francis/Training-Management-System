import type { ReactNode } from "react";
import { Link } from "react-router";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import type { SxProps, Theme } from "@mui/material/styles";

type Props = {
  icono?: ReactNode;
  etiqueta: string;
  valor?: ReactNode; // el número grande
  children?: ReactNode; // contenido en lugar del número (ej.: la lista de cumpleaños)
  a?: string; // la tarjeta lleva a otra pantalla…
  state?: unknown;
  onClick?: () => void; // …o abre algo debajo (activo = abierta)
  activo?: boolean;
  sx?: SxProps<Theme>;
};

// Tarjeta con un número destacado (Inicio, Asistencias). Si se puede tocar, se levanta al pasar el mouse.
export default function TarjetaIndicador({ icono, etiqueta, valor, children, a, state, onClick, activo = false, sx = [] }: Props) {
  const tocable = a !== undefined || onClick !== undefined;

  const contenido = (
    <CardContent sx={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 0.5, height: "100%", p: { xs: 1.5, sm: 2 } }}>
      {icono && <Box sx={{ display: "flex", color: "primary.main" }}>{icono}</Box>}
      <Typography sx={{ fontSize: "0.85rem", color: "text.secondary" }}>{etiqueta}</Typography>
      {/* Abajo de todo: así los números de tarjetas vecinas quedan a la misma altura aunque una etiqueta ocupe dos renglones. */}
      {valor !== undefined && (
        <Typography component="strong" sx={{ mt: "auto", fontSize: "2rem", fontWeight: 700, lineHeight: 1.15 }}>
          {valor}
        </Typography>
      )}
      {children}
    </CardContent>
  );

  return (
    <Card
      sx={[
        { height: "100%", transition: "border-color 0.15s, box-shadow 0.15s, transform 0.15s" },
        activo && { borderColor: "primary.main", bgcolor: "var(--color-primario-suave)" },
        tocable && {
          "&:hover": { borderColor: "primary.main", boxShadow: "var(--sombra-alta)", transform: "translateY(-2px)" },
          // En pantallas táctiles el "hover" queda pegado después de tocar.
          "@media (hover: none)": { "&:hover": { transform: "none", boxShadow: "var(--sombra)" } },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {a !== undefined ? (
        <CardActionArea component={Link} to={a} state={state} sx={{ height: "100%" }}>
          {contenido}
        </CardActionArea>
      ) : onClick ? (
        <CardActionArea onClick={onClick} aria-expanded={activo} sx={{ height: "100%" }}>
          {contenido}
        </CardActionArea>
      ) : (
        contenido
      )}
    </Card>
  );
}
