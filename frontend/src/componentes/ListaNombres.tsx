import type { ReactNode } from "react";
import { Link as RouterLink } from "react-router";
import Link from "@mui/material/Link";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import Typography from "@mui/material/Typography";

export type FilaNombre = { clave: number | string; a: string; nombre: string; detalle: ReactNode };

// Lista de alumnos con un dato al lado (Inicio, Asistencias): el nombre lleva a su pantalla.
export default function ListaNombres({ filas }: { filas: FilaNombre[] }) {
  return (
    <List disablePadding>
      {filas.map((fila) => (
        <ListItem
          key={fila.clave}
          disableGutters
          sx={{ flexWrap: "wrap", justifyContent: "space-between", gap: "0.25rem 1rem", py: 1.25, borderTop: 2, borderColor: "divider" }}
        >
          <Link component={RouterLink} to={fila.a} underline="hover">
            {fila.nombre}
          </Link>
          <Typography component="span" sx={{ color: "text.secondary" }}>
            {fila.detalle}
          </Typography>
        </ListItem>
      ))}
    </List>
  );
}
