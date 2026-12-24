import { useState, type FormEvent } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { authApi } from "../api/auth";
import EnlaceSinSesion from "../componentes/EnlaceSinSesion";
import { Flecha } from "../componentes/Iconos";
import PantallaSinSesion from "../componentes/PantallaSinSesion";

// "¿Olvidaste tu contraseña?": se pide el email y el sistema manda un link para elegir una nueva.
// La respuesta es la misma exista o no el email (no se revela quién tiene cuenta).
export default function OlvidePassword() {
  const [email, setEmail] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError("");
    setEnviando(true);
    try {
      setMensaje((await authApi.olvidePassword(email)).mensaje);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo enviar el link");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <PantallaSinSesion onSubmit={enviar}>
      {mensaje ? (
        <>
          <Alert severity="success">{mensaje}</Alert>
          <Typography sx={{ color: "text.secondary" }}>Revisá también la carpeta de spam. El link vence en 30 minutos.</Typography>
        </>
      ) : (
        <>
          <Typography sx={{ color: "text.secondary" }}>Escribí tu email y te mandamos un link para elegir una contraseña nueva.</Typography>
          <TextField type="email" label="Email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required autoFocus />
          {error && <Alert severity="error">{error}</Alert>}
          <Button type="submit" variant="contained" fullWidth disabled={enviando}>
            {enviando ? "Enviando…" : "Enviar link"}
          </Button>
        </>
      )}
      <EnlaceSinSesion a="/login">
        <Flecha hacia="atras" />
        Volver a ingresar
      </EnlaceSinSesion>
    </PantallaSinSesion>
  );
}
