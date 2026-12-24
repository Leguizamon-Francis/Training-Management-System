import { useEffect, useState } from "react";
import dayjs, { type Dayjs } from "dayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";

const FORMATO_API = "YYYY-MM-DD";
const INVALIDA = "invalida"; // lo que se avisa mientras la fecha está a medio escribir

interface Props {
  etiqueta: string;
  valor: string; // "aaaa-mm-dd" o "" (como lo manda y lo recibe la API)
  onCambio: (valor: string) => void;
  obligatorio?: boolean;
  max?: string; // "aaaa-mm-dd": no deja elegir días posteriores (ej.: hoy)
  min?: string;
  error?: boolean;
  ayuda?: string; // texto debajo del campo (o el mensaje de error)
  empezarPorAnio?: boolean; // el calendario abre eligiendo el año (ej.: fecha de nacimiento)
}

// Campo de fecha con el calendario de Material UI: se escribe dd-mm-aaaa o se elige en el calendario (en español,
// la semana empieza el lunes). En el celular el calendario se abre en una ventana.
// Si lo escrito no es una fecha válida, avisa "invalida" para que el servidor responda con su mensaje.
export default function CampoFecha({ etiqueta, valor, onCambio, obligatorio, max, min, error, ayuda, empezarPorAnio = false }: Props) {
  // El calendario trabaja con su propio valor mientras se escribe (una fecha a medias no es válida todavía).
  const [fecha, setFecha] = useState<Dayjs | null>(valor ? dayjs(valor) : null);

  // Si la fecha cambia desde afuera (ej.: el formulario se limpia), se actualiza el campo.
  useEffect(() => {
    setFecha((actual) => {
      // Es el aviso de la fecha a medio escribir: el campo sigue con lo suyo. Si se armara una fecha nueva con ese
      // texto, el calendario la tomaría como un cambio de afuera y borraría lo escrito (pasaba al empezar el año).
      if (valor === INVALIDA) return actual;
      if (!valor) return actual && !actual.isValid() ? actual : null;
      return actual?.isValid() && actual.format(FORMATO_API) === valor ? actual : dayjs(valor);
    });
  }, [valor]);

  return (
    <DatePicker
      label={etiqueta}
      value={fecha}
      format="DD-MM-YYYY"
      openTo={empezarPorAnio ? "year" : "day"}
      views={["year", "month", "day"]}
      maxDate={max ? dayjs(max) : undefined}
      minDate={min ? dayjs(min) : undefined}
      onChange={(nueva) => {
        setFecha(nueva);
        onCambio(nueva === null ? "" : nueva.isValid() ? nueva.format(FORMATO_API) : INVALIDA);
      }}
      slotProps={{
        // La ventana del calendario, con el mismo borde que las tarjetas.
        desktopPaper: { sx: { border: 2, borderColor: "divider", boxShadow: "var(--sombra-alta)" } },
        textField: {
          required: obligatorio,
          error,
          helperText: ayuda,
          fullWidth: true,
          // Igual que los demás campos de la app (ver MuiOutlinedInput en tema.ts): borde de 2px, fondo de
          // superficie, mismo alto y lo escrito en gris.
          sx: {
            "& .MuiPickersOutlinedInput-root": { bgcolor: "background.paper", pl: "0.75rem" },
            "& .MuiPickersOutlinedInput-notchedOutline": { borderWidth: 2, borderColor: "divider" },
            "& .MuiPickersOutlinedInput-root.Mui-focused .MuiPickersOutlinedInput-notchedOutline": { borderWidth: 2 },
            "& .MuiPickersInputBase-sectionsContainer": { py: "0.625rem", color: "text.secondary" },
          },
        },
      }}
    />
  );
}
