import { createTheme } from "@mui/material/styles";

// Tema de Material UI con los colores de DV Training (los mismos que las variables de estilos.css).
//
// Claro y oscuro: MUI pone en <html> el atributo data-tema="light" o "dark" y guarda la elección en este
// navegador (localStorage, clave "tema"). Las variables de estilos.css cambian con el mismo atributo.
// Por defecto, oscuro. public/tema-inicial.js lo aplica antes de dibujar, para que no parpadee en claro.
export const CLAVE_TEMA = "tema";

export const tema = createTheme({
  cssVariables: { colorSchemeSelector: "data-tema" },
  colorSchemes: {
    light: {
      palette: {
        primary: { main: "#0f766e", dark: "#115e59", contrastText: "#ffffff" },
        error: { main: "#b91c1c" },
        warning: { main: "#b45309" },
        success: { main: "#047857" },
        background: { default: "#f2f6f6", paper: "#ffffff" },
        text: { primary: "#1f2933", secondary: "#5b6876" },
        divider: "#d5e0e1",
      },
    },
    dark: {
      palette: {
        primary: { main: "#2dd4bf", dark: "#5eead4", contrastText: "#04302b" },
        error: { main: "#f87171" },
        warning: { main: "#fcd34d" },
        success: { main: "#6ee7b7" },
        background: { default: "#0f1720", paper: "#17212b" },
        text: { primary: "#e6edf3", secondary: "#a3b3c2" },
        divider: "#2e3d4b",
      },
    },
  },
  // Los mismos cortes que estilos.css: hasta 640 px (celular), hasta 760 px (menú en panel), 1440 px (monitor ancho).
  breakpoints: { values: { xs: 0, sm: 641, md: 761, lg: 1280, xl: 1440 } },
  shape: { borderRadius: 10 }, // 0.625rem, como --radio
  // Espacios en rem (spacing(1) = 0.5rem): crecen con la letra en pantallas grandes, como el resto de la app.
  spacing: (factor: number) => `${0.5 * factor}rem`,
  // Letra en semi negrita (600) en toda la app, para que se lea bien en grabaciones de pantalla.
  typography: {
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    fontWeightLight: 600,
    fontWeightRegular: 600,
    fontWeightMedium: 600,
    fontWeightBold: 700,
    h1: { fontSize: "1.6rem", fontWeight: 700, letterSpacing: "-0.01em", lineHeight: 1.25 },
    h2: { fontSize: "1.1rem", fontWeight: 700, letterSpacing: 0, lineHeight: 1.3 },
    button: { textTransform: "none", fontSize: "1rem" }, // en botones, mayúscula solo en la primera palabra
  },
  components: {
    // La app no se arma en el servidor: así las consultas de tamaño de pantalla responden bien desde el primer dibujo.
    MuiUseMediaQuery: { defaultProps: { noSsr: true } },
    // En oscuro, MUI aclara las superficies con un degradé: se quita para que tengan el color de --color-superficie.
    MuiPaper: { styleOverrides: { root: { backgroundImage: "none" } } },
    // Tarjetas con borde de 2px y sombra suave (como .tarjeta).
    MuiCard: {
      defaultProps: { variant: "outlined" },
      styleOverrides: {
        root: ({ theme }) => ({ border: `2px solid ${theme.vars.palette.divider}`, boxShadow: "var(--sombra)" }),
      },
    },
    MuiCardContent: {
      styleOverrides: {
        root: ({ theme }) => ({
          padding: "1.5rem",
          "&:last-child": { paddingBottom: "1.5rem" },
          [theme.breakpoints.down("sm")]: { padding: "1rem", "&:last-child": { paddingBottom: "1rem" } },
        }),
      },
    },
    // Botones: con relleno y sombra (principal) o con borde de 2px (secundario).
    MuiButton: {
      styleOverrides: {
        root: { lineHeight: 1.25 },
        sizeMedium: { padding: "0.625rem 1rem" },
        sizeSmall: { fontSize: "0.9rem", padding: "0.25rem 0.5rem" },
        contained: { boxShadow: "var(--sombra)", "&:hover": { boxShadow: "var(--sombra-alta)" } },
        // El borde de 2px se descuenta del relleno, así mide lo mismo que el botón relleno que tiene al lado.
        outlined: {
          borderWidth: 2,
          "&:hover": { borderWidth: 2 },
          "&.MuiButton-sizeMedium": { padding: "calc(0.625rem - 2px) calc(1rem - 2px)" },
          "&.MuiButton-sizeSmall": { padding: "calc(0.25rem - 2px) calc(0.5rem - 2px)" },
        },
      },
    },
    // Enlaces sin subrayar hasta pasar el mouse, con el grosor del texto de alrededor.
    MuiLink: { defaultProps: { underline: "hover" }, styleOverrides: { root: { fontWeight: "inherit" } } },
    // Campos: borde de 2px, fondo de superficie y alto parecido a los botones.
    MuiOutlinedInput: {
      styleOverrides: {
        root: ({ theme }) => ({
          backgroundColor: theme.vars.palette.background.paper,
          "& .MuiOutlinedInput-notchedOutline": { borderWidth: 2, borderColor: theme.vars.palette.divider },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderWidth: 2 },
        }),
        // Lo que se escribe, en gris; el título del campo, en el color del texto (regla de toda la app).
        input: ({ theme }) => ({ padding: "0.625rem 0.75rem", color: theme.vars.palette.text.secondary }),
        // En los de varios renglones el margen lo tiene el recuadro: el del texto se saca, si no quedaba doble.
        multiline: { padding: "0.625rem 0.75rem", "& .MuiOutlinedInput-input": { padding: 0 } },
      },
    },
    // Etiqueta flotante centrada en el campo (los campos son más bajos que los de MUI por defecto).
    MuiInputLabel: {
      styleOverrides: {
        root: ({ theme }) => ({
          color: theme.vars.palette.text.primary,
          transform: "translate(0.75rem, 0.65rem) scale(1)",
          "&.MuiInputLabel-shrink": { transform: "translate(0.875rem, -0.55rem) scale(0.8)" },
        }),
      },
    },
    MuiFormHelperText: { styleOverrides: { root: { marginLeft: "0.25rem", fontSize: "0.85rem" } } },
    // Tablas: títulos en mayúscula chica, líneas de 2px y la fila resaltada al pasar el mouse.
    MuiTableCell: {
      styleOverrides: {
        root: ({ theme }) => ({
          padding: "0.625rem 0.75rem",
          fontSize: "1rem",
          verticalAlign: "top",
          borderBottom: `2px solid ${theme.vars.palette.divider}`,
        }),
        head: ({ theme }) => ({
          fontSize: "0.78rem",
          fontWeight: 700,
          letterSpacing: "0.04em",
          textTransform: "uppercase",
          color: theme.vars.palette.text.secondary,
        }),
      },
    },
    MuiTableRow: {
      styleOverrides: { root: { transition: "background-color 0.12s", "&.MuiTableRow-hover:hover": { backgroundColor: "var(--color-primario-suave)" } } },
    },
    // Secciones desplegables (ficha del alumno): tarjetas separadas, con borde de 2px.
    MuiAccordion: {
      defaultProps: { disableGutters: true },
      styleOverrides: {
        root: ({ theme }) => ({
          marginBottom: "1rem",
          border: `2px solid ${theme.vars.palette.divider}`,
          borderRadius: "var(--radio)",
          boxShadow: "var(--sombra)",
          "&::before": { display: "none" },
          "&:last-of-type, &:first-of-type": { borderRadius: "var(--radio)" },
        }),
      },
    },
  },
});
