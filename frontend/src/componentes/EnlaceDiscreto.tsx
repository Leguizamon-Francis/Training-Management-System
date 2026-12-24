import type { ReactNode } from "react";
import { Link as RouterLink } from "react-router";
import Link from "@mui/material/Link";
import { Flecha } from "./Iconos";

// Enlace secundario, poco llamativo, con una flecha al final (ej.: "Ir a Membresías →").
export default function EnlaceDiscreto({ a, state, children }: { a: string; state?: unknown; children: ReactNode }) {
  return (
    <Link
      component={RouterLink}
      to={a}
      state={state}
      sx={{ fontSize: "0.9rem", color: "text.secondary", whiteSpace: "nowrap", py: { xs: 1, md: 0.75 }, "&:hover": { color: "primary.main" } }}
    >
      {children}
      <Flecha hacia="adelante" />
    </Link>
  );
}
