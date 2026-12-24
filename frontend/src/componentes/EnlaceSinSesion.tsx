import type { ReactNode } from "react";
import { Link as RouterLink } from "react-router";
import Link from "@mui/material/Link";

// "¿Olvidaste tu contraseña?", "Volver a ingresar": centrado, debajo del botón de las pantallas sin sesión.
export default function EnlaceSinSesion({ a, children }: { a: string; children: ReactNode }) {
  return (
    <Link component={RouterLink} to={a} sx={{ textAlign: "center", py: 0.5 }}>
      {children}
    </Link>
  );
}
