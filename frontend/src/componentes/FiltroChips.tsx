import Chip from "@mui/material/Chip";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import useMediaQuery from "@mui/material/useMediaQuery";
import type { Theme } from "@mui/material/styles";

interface Props<T extends string> {
  opciones: { valor: T; etiqueta: string }[];
  valor: T;
  onCambio: (valor: T) => void;
  ayuda: string; // para lectores de pantalla (ej.: "Filtrar por estado de la cuota")
}

// Filtro de una lista: en la computadora, botones redondeados (el elegido, relleno); en el celular, donde no entran,
// una lista desplegable.
export default function FiltroChips<T extends string>({ opciones, valor, onCambio, ayuda }: Props<T>) {
  const esCelular = useMediaQuery((theme: Theme) => theme.breakpoints.down("md"));

  if (esCelular) {
    return (
      <TextField
        select
        fullWidth
        value={valor}
        onChange={(e) => onCambio(e.target.value as T)}
        slotProps={{ select: { inputProps: { "aria-label": ayuda } } }}
        sx={{ mb: 2 }}
      >
        {opciones.map((opcion) => (
          <MenuItem key={opcion.valor} value={opcion.valor}>
            {opcion.etiqueta}
          </MenuItem>
        ))}
      </TextField>
    );
  }

  return (
    <Stack direction="row" role="group" aria-label={ayuda} sx={{ flexWrap: "wrap", gap: 1, mb: 2 }}>
      {opciones.map((opcion) => {
        const elegido = opcion.valor === valor;
        return (
          <Chip
            key={opcion.valor}
            label={opcion.etiqueta}
            color={elegido ? "primary" : "default"}
            variant={elegido ? "filled" : "outlined"}
            aria-pressed={elegido}
            onClick={() => onCambio(opcion.valor)}
            sx={{ fontSize: "0.9rem", borderWidth: 2, borderStyle: "solid", borderColor: elegido ? "primary.main" : "divider" }}
          />
        );
      })}
    </Stack>
  );
}
