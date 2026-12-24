import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ThemeProvider } from "@mui/material/styles";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { esES } from "@mui/x-date-pickers/locales";
import "dayjs/locale/es";
import App from "./App";
import { CLAVE_TEMA, tema } from "./tema";
import "./estilos.css";

// Calendarios en español: nombres de meses y días, la semana empieza el lunes y los botones dicen "Cancelar", etc.
const textosCalendario = esES.components.MuiLocalizationProvider.defaultProps.localeText;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider theme={tema} defaultMode="dark" modeStorageKey={CLAVE_TEMA}>
      <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="es" localeText={textosCalendario}>
        <App />
      </LocalizationProvider>
    </ThemeProvider>
  </StrictMode>,
);
