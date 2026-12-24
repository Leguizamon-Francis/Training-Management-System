import type { FormEvent, ReactNode } from "react";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Logo } from "./Iconos";

// Pantallas sin sesión (ingresar, olvidé la contraseña, restablecerla): una tarjeta centrada sobre un fondo con
// un degradé suave del color de marca, con el logo y el nombre arriba. La tarjeta es el formulario.
// sinValidarEnNavegador: los errores los muestra la pantalla (si no, el navegador avisa de los campos obligatorios vacíos).
export default function PantallaSinSesion({
  onSubmit,
  sinValidarEnNavegador = false,
  children,
}: {
  onSubmit: (evento: FormEvent<HTMLFormElement>) => void;
  sinValidarEnNavegador?: boolean;
  children: ReactNode;
}) {
  return (
    <Box
      component="main"
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        p: 2,
        background: "radial-gradient(circle at 50% 0%, var(--color-primario-suave), var(--color-fondo) 60%)",
      }}
    >
      <Card
        component="form"
        onSubmit={onSubmit}
        noValidate={sinValidarEnNavegador}
        sx={{
          width: "100%",
          maxWidth: "25rem",
          boxShadow: "var(--sombra-alta)",
          animation: "aparecer 0.25s ease-out",
          "@media (prefers-reduced-motion: reduce)": { animation: "none" },
        }}
      >
        <CardContent sx={{ p: { xs: 3, sm: 4 }, "&:last-child": { pb: { xs: 3, sm: 4 } } }}>
          <Stack spacing={2}>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", "& .logo": { width: "2.5rem", height: "2.5rem" } }}>
              <Logo />
              <div>
                <Typography variant="h1" sx={{ lineHeight: 1.1 }}>
                  DV Training
                </Typography>
                <Typography sx={{ color: "text.secondary", fontSize: "0.9rem" }}>Gestor para entrenadores</Typography>
              </div>
            </Stack>
            {children}
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
