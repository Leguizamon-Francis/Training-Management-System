import { useState, type FormEvent } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import FormControlLabel from "@mui/material/FormControlLabel";
import MenuItem from "@mui/material/MenuItem";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { pagosApi, type DatosPago, type MedioPago } from "../api/pagos";
import type { Plan } from "../api/planes";
import { formatearFecha, hoyComoTexto, sumarMeses } from "../utils/formato";
import { ETIQUETAS_MEDIO, importeParaEditar } from "../utils/pagos";
import AccionesFormulario from "./AccionesFormulario";
import CampoFecha from "./CampoFecha";
import { useEnvio } from "../hooks/useEnvio";

type TipoPago = DatosPago["tipo"];

// Cuotas que se pueden pagar juntas (el backend tiene el mismo tope).
const MAXIMO_CUOTAS_JUNTAS = 12;

// Recuadro de los formularios de pago (registrar y corregir), dentro de la sección del alumno.
export const RECUADRO_PAGO = { border: 2, borderColor: "divider", borderRadius: 1, p: 2, mb: 1 };

// Campos de a cuatro por fila en pantallas anchas, de a dos en las medianas y uno por fila en el celular.
export const GRILLA_PAGO = {
  display: "grid",
  gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))" },
  gap: 2,
};

interface Props {
  alumnoId: number;
  plan: Plan | null;
  inicioCuota: string | null; // dónde empieza la cuota que se paga; null = en la fecha de pago
  cantidadAdeudadas: number;
  onGuardado: () => void;
  onCancelar: () => void;
}

// Registro de un pago: cuotas mensuales (una o varias juntas, cada una completa) u otro concepto.
export default function FormularioPago({ alumnoId, plan, inicioCuota, cantidadAdeudadas, onGuardado, onCancelar }: Props) {
  // Importe que se propone para las cuotas: precio de la membresía × cantidad. Si todavía no tiene precio (0),
  // queda vacío para completarlo a mano.
  const importeSugerido = (cantidad: number) =>
    plan && Number(plan.precioMensual) > 0 ? importeParaEditar(Number(plan.precioMensual) * cantidad) : "";
  const [tipo, setTipo] = useState<TipoPago>("CUOTA");
  const [fecha, setFecha] = useState(hoyComoTexto());
  const [medio, setMedio] = useState<MedioPago>("EFECTIVO");
  const [importe, setImporte] = useState(importeSugerido(1));
  const [cantidad, setCantidad] = useState(1);
  const [concepto, setConcepto] = useState("");
  const { guardando, error, setError, errores, setErrores, erroresDe, enviar } = useEnvio("No se pudo registrar el pago");


  // Al cambiar de tipo se propone el importe que corresponde.
  function cambiarTipo(nuevo: TipoPago) {
    setTipo(nuevo);
    setErrores({});
    setError("");
    setImporte(nuevo === "CUOTA" ? importeSugerido(1) : "");
    setCantidad(1);
  }

  // Con varias cuotas se propone el total; se puede cambiar a mano.
  function cambiarCantidad(nueva: number) {
    setCantidad(nueva);
    setImporte(importeSugerido(nueva));
  }

  function guardar(evento: FormEvent<HTMLFormElement>) {
    const datos: DatosPago =
      tipo === "CUOTA" ? { tipo, fecha, importe, medio, cantidad } : { tipo, fecha, importe, concepto, medio };
    return enviar(evento, async () => {
      await pagosApi.registrar(alumnoId, datos);
      onGuardado();
    });
  }

  const sinPlan = tipo === "CUOTA" && !plan;
  const varias = tipo === "CUOTA" && cantidad > 1;
  const inicio = inicioCuota ?? (/^\d{4}-\d{2}-\d{2}$/.test(fecha) ? fecha : null);

  return (
    <Stack component="form" spacing={2} onSubmit={guardar} noValidate sx={RECUADRO_PAGO}>
      <Typography variant="h2" component="h3" sx={{ fontSize: "1rem" }}>
        Registrar pago
      </Typography>
      {error && <Alert severity="error">{error}</Alert>}

      <RadioGroup row aria-label="Tipo de pago" value={tipo} onChange={(e) => cambiarTipo(e.target.value as TipoPago)}>
        <FormControlLabel value="CUOTA" control={<Radio />} label="Cuota mensual" />
        <FormControlLabel value="OTRO" control={<Radio />} label="Otro concepto" />
      </RadioGroup>

      {sinPlan && (
        <Alert severity="error">El alumno no tiene una membresía asignada. Asignásela desde su ficha (Membresía) para registrar cuotas.</Alert>
      )}

      <Box sx={GRILLA_PAGO}>
        <CampoFecha
          etiqueta="Fecha de pago"
          obligatorio
          valor={fecha}
          onCambio={setFecha}
          max={hoyComoTexto()}
          error={Boolean(errores.fecha?.length)}
          ayuda={errores.fecha?.join(" ")}
        />
        <TextField select label="Medio de pago" required value={medio} onChange={(e) => setMedio(e.target.value as MedioPago)} {...erroresDe("medio")}>
          {Object.entries(ETIQUETAS_MEDIO).map(([valor, etiqueta]) => (
            <MenuItem key={valor} value={valor}>
              {etiqueta}
            </MenuItem>
          ))}
        </TextField>

        {tipo === "CUOTA" ? (
          <TextField
            select
            label="Cantidad de cuotas"
            required
            value={cantidad}
            onChange={(e) => cambiarCantidad(Number(e.target.value))}
            {...erroresDe("cantidad")}
          >
            {Array.from({ length: MAXIMO_CUOTAS_JUNTAS }, (_, i) => i + 1).map((numero) => (
              <MenuItem key={numero} value={numero}>
                {numero === 1 ? "1 cuota" : `${numero} cuotas`}
              </MenuItem>
            ))}
          </TextField>
        ) : (
          <TextField
            label="Concepto"
            required
            value={concepto}
            onChange={(e) => setConcepto(e.target.value)}
            placeholder="Ej.: remera, evaluación extra"
            {...erroresDe("concepto")}
          />
        )}

        <TextField
          label={tipo === "OTRO" ? "Importe" : varias ? "Importe total" : "Importe de la cuota"}
          required
          value={importe}
          onChange={(e) => setImporte(e.target.value)}
          placeholder="Ej.: 25.000"
          slotProps={{ htmlInput: { inputMode: "decimal" } }}
          {...erroresDe("importe")}
        />
      </Box>

      {tipo === "CUOTA" && inicio && (
        <Typography sx={{ color: "text.secondary" }}>
          {varias ? `Las ${cantidad} cuotas cubren` : "La cuota cubre"} del {formatearFecha(inicio)} al {formatearFecha(sumarMeses(inicio, cantidad))}.
          {cantidadAdeudadas > 1 &&
            ` Debe ${cantidadAdeudadas} cuotas: ${varias ? `estos pagos cubren las ${Math.min(cantidad, cantidadAdeudadas)} más viejas` : "este pago cubre la más vieja"}.`}
        </Typography>
      )}

      <AccionesFormulario>
        <Button variant="outlined" onClick={onCancelar}>
          Cancelar
        </Button>
        <Button type="submit" variant="contained" disabled={guardando || sinPlan}>
          {guardando ? "Guardando…" : varias ? `Registrar ${cantidad} cuotas` : "Registrar pago"}
        </Button>
      </AccionesFormulario>
    </Stack>
  );
}
