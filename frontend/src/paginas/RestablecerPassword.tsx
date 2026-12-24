import { useState, type FormEvent } from "react";
import { Link as RouterLink, useSearchParams } from "react-router";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { authApi } from "../api/auth";
import { ErrorApi } from "../api/cliente";
import EnlaceSinSesion from "../componentes/EnlaceSinSesion";
import PantallaSinSesion from "../componentes/PantallaSinSesion";
import { mostrarErrores } from "../utils/errores";

// Se llega desde el link del mail (/restablecer-password?token=…) para elegir una contraseña nueva.
export default function RestablecerPassword() {
  const token = useSearchParams()[0].get("token") ?? "";
  const [nueva, setNueva] = useState("");
  const [repetida, setRepetida] = useState("");
  const [errores, setErrores] = useState<Record<string, string[]>>({});
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [listo, setListo] = useState(false);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError("");
    setErrores({});
    if (nueva !== repetida) {
      setErrores({ repetida: ["Las dos contraseñas no coinciden"] });
      return;
    }
    setEnviando(true);
    try {
      await authApi.restablecerPassword(token, nueva);
      setListo(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cambiar la contraseña");
      if (err instanceof ErrorApi) setErrores(err.campos);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <PantallaSinSesion onSubmit={enviar} sinValidarEnNavegador>
      {listo ? (
        <>
          <Alert severity="success">Listo: tu contraseña se cambió. Por seguridad se cerraron las sesiones abiertas.</Alert>
          <Button variant="contained" fullWidth component={RouterLink} to="/login">
            Ingresar
          </Button>
        </>
      ) : !token ? (
        <>
          <Alert severity="error">El link está incompleto. Copialo entero desde el mail o pedí uno nuevo.</Alert>
          <EnlaceSinSesion a="/olvide-password">Pedir un link nuevo</EnlaceSinSesion>
        </>
      ) : (
        <>
          <Typography sx={{ color: "text.secondary" }}>Elegí tu contraseña nueva (mínimo 8 caracteres).</Typography>
          <TextField
            type="password"
            label="Contraseña nueva"
            value={nueva}
            onChange={(e) => setNueva(e.target.value)}
            autoComplete="new-password"
            autoFocus
            {...mostrarErrores(errores.nueva)}
          />
          <TextField
            type="password"
            label="Repetila"
            value={repetida}
            onChange={(e) => setRepetida(e.target.value)}
            autoComplete="new-password"
            {...mostrarErrores(errores.repetida)}
          />
          {error && <Alert severity="error">{error}</Alert>}
          <Button type="submit" variant="contained" fullWidth disabled={enviando}>
            {enviando ? "Guardando…" : "Guardar contraseña"}
          </Button>
          <EnlaceSinSesion a="/olvide-password">Pedir un link nuevo</EnlaceSinSesion>
        </>
      )}
    </PantallaSinSesion>
  );
}
