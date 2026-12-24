import { Suspense, useEffect, useRef, useState, type FocusEvent, type MouseEvent, type ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Drawer from "@mui/material/Drawer";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Toolbar from "@mui/material/Toolbar";
import useMediaQuery from "@mui/material/useMediaQuery";
import type { Theme } from "@mui/material/styles";
import { useEtiquetasTablas } from "../hooks/useEtiquetasTablas";
import { linkChatWhatsApp } from "../utils/whatsapp";
import {
  IconoAlumnos,
  IconoAsistencia,
  IconoConfiguracion,
  IconoCuota,
  IconoEvaluacion,
  IconoMensaje,
  IconoMenu,
  IconoPanelLateral,
  IconoRutina,
  IconoSalir,
  Logo,
} from "./Iconos";
import Cargando from "./Cargando";
import { useEsDemo, useSesion } from "./Sesion";

// El editor de rutinas va sin marca de agua: ahí importa solo la planilla.
const ES_EDITOR_RUTINA = /^\/rutinas\/(editar\/\d+|(\d+|sin-alumno)\/nueva)/;

// En las tablas, un clic en cualquier parte de una fila abre su enlace principal (el que tiene la clase
// "enlace-fila", normalmente el nombre). Los otros botones y enlaces de la fila funcionan como siempre.
function abrirFila(evento: MouseEvent) {
  const objetivo = evento.target as HTMLElement;
  if (objetivo.closest("a, button, input, select, label")) return;
  if (window.getSelection()?.toString()) return; // estaba seleccionando texto para copiarlo
  objetivo.closest(".tabla tr")?.querySelector<HTMLAnchorElement>("a.enlace-fila")?.click();
}

// Contacto para quien mira la demo y quiere el sistema.
const LINK_INFO_DEMO = linkChatWhatsApp("3424364254", "Hola Francis, quiero más información sobre DV Training");

const SECCIONES = [
  { a: "/alumnos", texto: "Alumnos", icono: <IconoAlumnos /> },
  { a: "/membresias", texto: "Membresías", icono: <IconoCuota /> },
  { a: "/rutinas", texto: "Rutinas", icono: <IconoRutina /> },
  { a: "/evaluaciones", texto: "Evaluaciones", icono: <IconoEvaluacion /> },
  { a: "/asistencias", texto: "Asistencias", icono: <IconoAsistencia /> },
];

// Ancho del menú lateral en la compu: abierto (íconos y nombres) o achicado (solo íconos).
const ANCHO_ABIERTO = "15rem";
const ANCHO_ACHICADO = "4.5rem";

// Achicado o no, se recuerda en este navegador.
const CLAVE_ACHICADO = "menuAchicado";
function leerAchicado() {
  try {
    return localStorage.getItem(CLAVE_ACHICADO) !== "no"; // por defecto, achicado
  } catch {
    return true;
  }
}

// Un renglón del menú: enlace (NavLink marca la sección actual con la clase "active") o botón.
// Achicado, solo se ve el ícono (el menú se despliega al pasar el mouse).
function Opcion(
  props: { icono: ReactNode; texto: string; achicado: boolean; alCelular: boolean } & (
    { a: string } | { onClick: () => void }
  ),
) {
  const { icono, texto, achicado, alCelular } = props;
  return (
    <ListItemButton
      {...("a" in props ? { component: NavLink, to: props.a } : { onClick: props.onClick })}
      aria-label={achicado ? texto : undefined}
      sx={{
        minHeight: "2.75rem",
        mx: 1,
        my: 0.25,
        px: 1.5,
        borderRadius: 1,
        color: "text.secondary",
        // En el celular el panel entra desde la derecha: los nombres van alineados a la derecha, con el ícono al final.
        ...(alCelular && { flexDirection: "row-reverse", textAlign: "right", py: 1.25 }),
        "&:hover": { color: "text.primary" },
        "&.active": { bgcolor: "var(--color-primario-suave)", color: "primary.main" },
      }}
    >
      <ListItemIcon sx={{ minWidth: 0, color: "inherit", ...(alCelular ? { ml: 1.5 } : { mr: achicado ? 0 : 1.5 }) }}>
        {icono}
      </ListItemIcon>
      {!achicado && (
        <ListItemText
          primary={texto}
          slotProps={{ primary: { noWrap: true, sx: { fontSize: alCelular ? "1.05rem" : "1rem" } } }}
        />
      )}
    </ListItemButton>
  );
}

// Estructura común de las pantallas internas: menú lateral + contenido.
export default function Layout() {
  const { cerrarSesion } = useSesion();
  const esDemo = useEsDemo();
  const { pathname } = useLocation();
  const contenido = useRef<HTMLElement>(null);
  useEtiquetasTablas(contenido);

  // Hasta 760 px el menú es un panel que se abre con un botón; en pantallas más anchas, una columna a la izquierda.
  const esCelular = useMediaQuery((theme: Theme) => theme.breakpoints.down("md"));
  const [panelAbierto, setPanelAbierto] = useState(false);
  const [achicado, setAchicado] = useState(leerAchicado);
  // Achicado, el menú se despliega (con los nombres) mientras el mouse está encima, por arriba de la página y sin
  // correrla; al sacar el mouse vuelve a los íconos. Con el teclado (Tab) se despliega igual.
  const [desplegado, setDesplegado] = useState(false);
  const esperaDesplegar = useRef<number | undefined>(undefined);

  useEffect(() => {
    setPanelAbierto(false);
    setDesplegado(false);
  }, [pathname]);

  useEffect(() => () => window.clearTimeout(esperaDesplegar.current), []);

  // Una pausa cortita antes de desplegar, para que no se abra si el mouse solo pasa de largo.
  function entrarMouse() {
    window.clearTimeout(esperaDesplegar.current);
    esperaDesplegar.current = window.setTimeout(() => setDesplegado(true), 120);
  }

  function salirMouse() {
    window.clearTimeout(esperaDesplegar.current);
    setDesplegado(false);
  }

  function entrarFoco(evento: FocusEvent<HTMLElement>) {
    if (evento.target.matches(":focus-visible")) setDesplegado(true);
  }

  function salirFoco(evento: FocusEvent<HTMLElement>) {
    if (!evento.currentTarget.contains(evento.relatedTarget)) setDesplegado(false);
  }

  function cambiarAchicado() {
    const nuevo = !achicado;
    setAchicado(nuevo);
    setDesplegado(false);
    try {
      localStorage.setItem(CLAVE_ACHICADO, nuevo ? "si" : "no");
    } catch {
      // Sin almacenamiento, vale hasta que se recargue la página.
    }
  }

  // En la demo los botones se ven todos (para mostrar el sistema completo), pero los marcados con
  // data-no-en-demo (WhatsApp, descargas, cambios de la cuenta) no hacen nada: muestran un aviso.
  const [avisoDemo, setAvisoDemo] = useState(false);
  useEffect(() => {
    if (!esDemo) return;
    let temporizador: number | undefined;
    function frenar(evento: Event) {
      if (!(evento.target instanceof Element) || !evento.target.closest("[data-no-en-demo]")) return;
      evento.preventDefault();
      evento.stopPropagation();
      setAvisoDemo(true);
      window.clearTimeout(temporizador);
      temporizador = window.setTimeout(() => setAvisoDemo(false), 3000);
    }
    document.addEventListener("click", frenar, true); // en captura: antes que el onClick del botón
    return () => {
      document.removeEventListener("click", frenar, true);
      window.clearTimeout(temporizador);
    };
  }, [esDemo]);

  const sinNombres = !esCelular && achicado && !desplegado;
  // anchoMenu: lo que el menú le ocupa a la página. anchoPanel: lo que se ve (más ancho mientras está desplegado).
  const anchoMenu = esCelular ? "0px" : achicado ? ANCHO_ACHICADO : ANCHO_ABIERTO;
  const anchoPanel = sinNombres ? ANCHO_ACHICADO : ANCHO_ABIERTO;

  const opciones = (
    <Box component="nav" aria-label="Secciones" sx={{ display: "flex", flexDirection: "column", flex: 1 }}>
      <List disablePadding>
        {SECCIONES.map((seccion) => (
          <Opcion
            key={seccion.a}
            a={seccion.a}
            texto={seccion.texto}
            icono={seccion.icono}
            achicado={sinNombres}
            alCelular={esCelular}
          />
        ))}
      </List>
      <List disablePadding sx={{ mt: "auto", pt: 1, borderTop: 2, borderColor: "divider" }}>
        <Opcion
          a="/configuracion"
          texto="Configuración"
          icono={<IconoConfiguracion />}
          achicado={sinNombres}
          alCelular={esCelular}
        />
        <Opcion
          onClick={() => cerrarSesion()}
          texto={esDemo ? "Salir de la demo" : "Cerrar sesión"}
          icono={<IconoSalir />}
          achicado={sinNombres}
          alCelular={esCelular}
        />
        {!esCelular && (
          <Opcion
            onClick={cambiarAchicado}
            texto={achicado ? "Dejar el menú abierto" : "Achicar menú"}
            icono={<IconoPanelLateral />}
            achicado={sinNombres}
            alCelular={false}
          />
        )}
      </List>
    </Box>
  );

  // El logo con el nombre lleva a Inicio (no hay "Inicio" en el menú).
  const marca = (
    <Box
      component={Link}
      to="/"
      aria-label={sinNombres ? "Inicio" : undefined}
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 1,
        fontWeight: 700,
        color: "text.primary",
        textDecoration: "none",
        whiteSpace: "nowrap",
        "& .logo": { width: "2rem", height: "2rem", flexShrink: 0 },
      }}
    >
      <Logo />
      {!sinNombres && "DV Training"}
    </Box>
  );

  return (
    <Box sx={{ display: "flex", minHeight: "100vh", "--ancho-menu": anchoMenu }}>
      {!ES_EDITOR_RUTINA.test(pathname) && (
        <div className="marca-agua" aria-hidden="true">
          <Logo />
          <span>DV Training</span>
        </div>
      )}

      {esCelular ? (
        // Celular: panel que entra desde la derecha, con "Cerrar" arriba y las secciones debajo, al alcance del pulgar.
        <Drawer
          anchor="right"
          open={panelAbierto}
          onClose={() => setPanelAbierto(false)}
          slotProps={{
            paper: {
              id: "panel-menu",
              sx: {
                width: "min(17rem, 82vw)",
                pt: "calc(0.75rem + env(safe-area-inset-top))",
                pb: "calc(1.25rem + env(safe-area-inset-bottom))",
                borderLeft: 2,
                borderColor: "divider",
              },
            },
          }}
        >
          <Button
            variant="outlined"
            onClick={() => setPanelAbierto(false)}
            sx={{ alignSelf: "flex-end", mx: 2, mb: 1, borderWidth: 2 }}
          >
            Cerrar ✕
          </Button>
          {opciones}
        </Drawer>
      ) : (
        // Compu: columna fija a la izquierda, que se achica a íconos.
        <Drawer
          variant="permanent"
          sx={{
            width: anchoMenu,
            flexShrink: 0,
            transition: (theme) => theme.transitions.create("width", { duration: theme.transitions.duration.shorter }),
            "@media print": { display: "none" },
          }}
          slotProps={{
            paper: {
              onMouseEnter: entrarMouse,
              onMouseLeave: salirMouse,
              onFocus: entrarFoco,
              onBlur: salirFoco,
              sx: {
                width: anchoPanel,
                overflowX: "hidden",
                borderRight: 2,
                borderColor: "divider",
                boxShadow: achicado && desplegado ? "var(--sombra-alta)" : "var(--sombra)",
                transition: (theme) =>
                  theme.transitions.create("width", { duration: theme.transitions.duration.shorter }),
              },
            },
          }}
        >
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: sinNombres ? "center" : "flex-start",
              minHeight: "4rem",
              px: sinNombres ? 0 : 2.5,
            }}
          >
            {marca}
          </Box>
          {opciones}
        </Drawer>
      )}

      <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        {/* En la demo, siempre a la vista: que nadie crea que está en un sistema real. */}
        {esDemo && (
          <div className="franja-demo" role="status">
            <strong>Modo demo</strong> · Datos ficticios, solo lectura: los cambios no se guardan.
          </div>
        )}
        {esCelular && (
          <AppBar
            position="static"
            color="inherit"
            elevation={0}
            sx={{
              borderBottom: 2,
              borderColor: "divider",
              boxShadow: "var(--sombra)",
              "@media print": { display: "none" },
            }}
          >
            <Toolbar sx={{ justifyContent: "space-between", gap: 1 }}>
              {marca}
              <Button
                variant="outlined"
                startIcon={<IconoMenu />}
                aria-expanded={panelAbierto}
                aria-controls="panel-menu"
                onClick={() => setPanelAbierto(true)}
                sx={{ borderWidth: 2, minHeight: "2.5rem" }}
              >
                Menú
              </Button>
            </Toolbar>
          </AppBar>
        )}
        <main className={`contenedor${esDemo ? " con-boton-info" : ""}`} ref={contenido} onClick={abrirFila}>
          <Suspense fallback={<Cargando />}>
            <Outlet />
          </Suspense>
        </main>
      </Box>

      {esDemo && (
        <a className="boton-info-demo" href={LINK_INFO_DEMO} target="_blank" rel="noopener noreferrer">
          <IconoMensaje />
          Quiero más información sobre este Software
        </a>
      )}
      {avisoDemo && (
        <div className="aviso-demo" role="status">
          Es una demo: esta función no está disponible.
        </div>
      )}
    </Box>
  );
}
