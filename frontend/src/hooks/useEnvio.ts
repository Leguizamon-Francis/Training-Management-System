import { useState, type FormEvent } from "react";
import { ErrorApi } from "../api/cliente";
import { mostrarErrores } from "../utils/errores";

// Envío de un formulario: mientras guarda, "guardando" está en true (para deshabilitar el botón); si falla, deja el
// mensaje general en "error" y los de cada campo en "errores" (como los manda la API, ej.: { dni: ["..."] }).
// enviar() devuelve true si la acción salió bien. erroresDe(campo) da la marca y el mensaje para un TextField.
export function useEnvio(mensajeError = "No se pudo guardar") {
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [errores, setErrores] = useState<Record<string, string[]>>({});

  async function enviar(evento: FormEvent | null, accion: () => Promise<void>): Promise<boolean> {
    evento?.preventDefault();
    setError("");
    setErrores({});
    setGuardando(true);
    try {
      await accion();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : mensajeError);
      if (err instanceof ErrorApi) setErrores(err.campos);
      return false;
    } finally {
      setGuardando(false);
    }
  }

  const erroresDe = (campo: string) => mostrarErrores(errores[campo]);

  return { guardando, error, setError, errores, setErrores, erroresDe, enviar };
}
