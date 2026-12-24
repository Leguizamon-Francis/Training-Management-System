import type { ReactNode } from "react";
import { Link as RouterLink } from "react-router";
import Link from "@mui/material/Link";
import { Flecha } from "./Iconos";

// Enlace "← Pantalla anterior", arriba del título.
export default function Volver({ a, state, children }: { a: string; state?: unknown; children: ReactNode }) {
  return (
    <Link component={RouterLink} to={a} state={state} sx={{ display: "inline-block", mb: 1.5 }}>
      <Flecha hacia="atras" />
      {children}
    </Link>
  );
}
