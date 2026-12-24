import { useEffect, useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { authApi } from "../api/auth";
import EnlaceSinSesion from "../componentes/EnlaceSinSesion";
import { Flecha } from "../componentes/Iconos";
import PantallaSinSesion from "../componentes/PantallaSinSesion";
import { useSesion } from "../componentes/Sesion";

export default function Login() {
  const { usuario, iniciarSesion, entrarDemo } = useSesion();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [demoHabilitada, setDemoHabilitada] = useState(false);

  // El botón "VER DEMO GRATUITA" aparece solo si la demo está prendida (DEMO_HABILITADA en el servidor).
  useEffect(() => {
    authApi
      .demoHabilitada()
      .then((respuesta) => setDemoHabilitada(respuesta.habilitada))
      .catch(() => setDemoHabilitada(false));
  }, []);

  if (usuario) {
    return <Navigate to="/" replace />;
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError("");
    setEnviando(true);
    try {
      await iniciarSesion(email, password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo iniciar sesión");
    } finally {
      setEnviando(false);
    }
  }

  async function verDemo() {
    setError("");
    setEnviando(true);
    try {
      await entrarDemo();
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo abrir la demo");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <PantallaSinSesion onSubmit={enviar}>
      <Typography sx={{ color: "text.secondary" }}>Ingresá con tu email y contraseña.</Typography>

      <TextField type="email" label="Email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required autoFocus />
      <TextField
        type="password"
        label="Contraseña"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoComplete="current-password"
        required
      />

      {error && <Alert severity="error">{error}</Alert>}

      <Button type="submit" variant="contained" fullWidth disabled={enviando}>
        {enviando ? "Ingresando…" : "Ingresar"}
      </Button>
      <EnlaceSinSesion a="/olvide-password">¿Olvidaste tu contraseña?</EnlaceSinSesion>

      {demoHabilitada && (
        // "Ver demo", separado del ingreso con una línea.
        <Box sx={{ pt: 2, borderTop: 2, borderColor: "divider", textAlign: "center" }}>
          <Typography sx={{ color: "text.secondary", mb: 1 }}>¿Querés conocer el sistema?</Typography>
          {/* Para quien entra por primera vez: se distingue de "Ingresar" (relleno) con el borde y el fondo suave del
              color de marca, sin competir con él. */}
          <Button
            variant="outlined"
            fullWidth
            onClick={verDemo}
            disabled={enviando}
            endIcon={<Flecha hacia="adelante" />}
            sx={{
              py: "calc(0.75rem - 2px)",
              bgcolor: "var(--color-primario-suave)",
              borderColor: "primary.main",
              fontWeight: 700,
              letterSpacing: "0.04em",
              "&:hover": { bgcolor: "background.paper", borderColor: "primary.main" },
              "& .MuiButton-endIcon": { transition: "transform 0.15s" },
              "&:hover .MuiButton-endIcon": { transform: "translateX(3px)" },
              "@media (prefers-reduced-motion: reduce)": { "& .MuiButton-endIcon": { transition: "none" } },
            }}
          >
            VER DEMO GRATUITA
          </Button>
        </Box>
      )}
    </PantallaSinSesion>
  );
}
