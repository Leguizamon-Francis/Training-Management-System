import { useState, type FormEvent } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { pagosApi, type MedioPago, type Pago } from "../api/pagos";
import { formatearFecha, hoyComoTexto } from "../utils/formato";
import { ETIQUETAS_MEDIO, importeParaEditar } from "../utils/pagos";
import AccionesFormulario from "./AccionesFormulario";
import CampoFecha from "./CampoFecha";
import { GRILLA_PAGO, RECUADRO_PAGO } from "./FormularioPago";
import { useEnvio } from "../hooks/useEnvio";

interface Props {
  pago: Pago;
  onGuardado: () => void;
  onCancelar: () => void;
}

// Corrige un pago ya registrado. El período de la cuota no cambia: las cuotas se encadenan.
export default function FormularioCorregirPago({ pago, onGuardado, onCancelar }: Props) {
  const [fecha, setFecha] = useState(pago.fecha.slice(0, 10));
  const [medio, setMedio] = useState<MedioPago>(pago.medio);
  const [importe, setImporte] = useState(importeParaEditar(pago.importe));
  const [concepto, setConcepto] = useState(pago.concepto);
  const { guardando, error, errores, erroresDe, enviar } = useEnvio("No se pudo corregir el pago");


  function guardar(evento: FormEvent<HTMLFormElement>) {
    return enviar(evento, async () => {
      await pagosApi.corregir(pago.id, { fecha, importe, medio, concepto });
      onGuardado();
    });
  }

  return (
    <Stack component="form" spacing={2} onSubmit={guardar} noValidate sx={RECUADRO_PAGO}>
      <Typography variant="h2" component="h3" sx={{ fontSize: "1rem" }}>
        Editar pago
      </Typography>
      {error && <Alert severity="error">{error}</Alert>}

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
        {!pago.cuota && <TextField label="Concepto" required value={concepto} onChange={(e) => setConcepto(e.target.value)} {...erroresDe("concepto")} />}
        <TextField
          label="Importe"
          required
          value={importe}
          onChange={(e) => setImporte(e.target.value)}
          slotProps={{ htmlInput: { inputMode: "decimal" } }}
          {...erroresDe("importe")}
        />
      </Box>

      {pago.cuota && (
        <Typography sx={{ color: "text.secondary" }}>
          La cuota sigue cubriendo del {formatearFecha(pago.cuota.desde)} al {formatearFecha(pago.cuota.vence)}: corregir el pago no cambia ese período
          ni la deuda.
        </Typography>
      )}

      <AccionesFormulario>
        <Button variant="outlined" onClick={onCancelar}>
          Cancelar
        </Button>
        <Button type="submit" variant="contained" disabled={guardando}>
          {guardando ? "Guardando…" : "Guardar corrección"}
        </Button>
      </AccionesFormulario>
    </Stack>
  );
}
