import { useState, type ReactNode } from "react";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { alumnosApi } from "../api/alumnos";
import { planesApi, type Plan } from "../api/planes";
import { useCarga } from "../hooks/useCarga";
import { textoPrecioPlan } from "../utils/pagos";
import { useConfirmar } from "./Confirmar";

interface Props {
  alumnoId: number;
  planActual: Plan | null;
  onCambio: () => void;
  conEtiqueta?: boolean; // en la ficha no: la sección ya se llama "Membresía"
  children?: ReactNode; // lo que va al lado de la lista (ej.: el estado de la cuota)
}

// Lista desplegable para asignar o cambiar la membresía de un alumno (se guarda al elegir, después de confirmar).
export default function SelectorPlan({ alumnoId, planActual, onCambio, conEtiqueta = true, children }: Props) {
  const confirmar = useConfirmar();
  const { datos: planes, error, setError } = useCarga(() => planesApi.listar(), []);
  const [guardando, setGuardando] = useState(false);

  async function cambiar(valor: string) {
    // Si se cancela la confirmación, la lista vuelve sola a la membresía actual (su valor sale de planActual).
    const nuevo = planes?.find((plan) => String(plan.id) === valor) ?? null;
    let pregunta: string;
    let accion: string;
    if (!planActual) [pregunta, accion] = [`¿Asignar la membresía "${nuevo?.nombre}"?`, "Asignar"];
    else if (!nuevo) [pregunta, accion] = [`¿Quitar la membresía "${planActual.nombre}"?`, "Quitar"];
    else [pregunta, accion] = [`¿Cambiar la membresía de "${planActual.nombre}" a "${nuevo.nombre}"?`, "Cambiar"];
    if (!(await confirmar({ titulo: pregunta, textoConfirmar: accion }))) return;

    setGuardando(true);
    setError("");
    try {
      await alumnosApi.cambiarPlan(alumnoId, nuevo?.id ?? null);
      onCambio();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cambiar la membresía");
    } finally {
      setGuardando(false);
    }
  }

  // Mientras llegan las membresías, la lista solo tiene la actual (si no, MUI avisa que el valor no está entre las opciones).
  const opciones = planes ?? (planActual ? [planActual] : []);

  return (
    <Stack direction="row" sx={{ flexWrap: "wrap", alignItems: "center", gap: 1, mb: 1.5, maxWidth: "100%" }}>
      <TextField
        select
        label={conEtiqueta ? "Membresía" : undefined}
        value={planActual ? String(planActual.id) : ""}
        onChange={(e) => cambiar(e.target.value)}
        disabled={guardando}
        slotProps={{ select: { displayEmpty: true, inputProps: { "aria-label": "Membresía" } }, inputLabel: { shrink: true } }}
        sx={{ minWidth: "min(16rem, 100%)", maxWidth: "100%" }}
      >
        <MenuItem value="">Sin membresía</MenuItem>
        {opciones.map((plan) => (
          <MenuItem key={plan.id} value={String(plan.id)}>
            {plan.nombre} — {textoPrecioPlan(plan.precioMensual)}
          </MenuItem>
        ))}
      </TextField>
      {children}
      {error && (
        <Typography component="span" sx={{ color: "error.main", fontSize: "0.85rem" }}>
          {error}
        </Typography>
      )}
    </Stack>
  );
}
