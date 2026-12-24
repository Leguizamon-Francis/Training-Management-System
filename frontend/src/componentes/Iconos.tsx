import type { ReactNode } from "react";

// Íconos dibujados acá mismo (SVG), para no sumar una librería. Toman el color del texto.
function Icono({ children }: { children: ReactNode }) {
  return (
    <svg className="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

// Flecha que acompaña un texto ("Volver", "Ver historial", variaciones): del tamaño de la letra.
// Se dibuja hacia la derecha y se gira para las otras direcciones.
const GIRO_FLECHA = { adelante: 0, abajo: 90, atras: 180, arriba: 270 };

export function Flecha({ hacia }: { hacia: keyof typeof GIRO_FLECHA }) {
  return (
    <svg className={`flecha flecha-${hacia}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <g transform={`rotate(${GIRO_FLECHA[hacia]} 12 12)`}>
        <path d="M4.5 12h14M13 6.5l5.5 5.5-5.5 5.5" />
      </g>
    </svg>
  );
}

export function IconoAlumnos() {
  return (
    <Icono>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.6-3.6 3-5.5 6.5-5.5s5.9 1.9 6.5 5.5" />
      <path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c2 .7 3.2 2.4 3.5 5.2" />
    </Icono>
  );
}

export function IconoCuota() {
  return (
    <Icono>
      <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
      <path d="M3 10h18M7 15h3" />
    </Icono>
  );
}

export function IconoEvaluacion() {
  return (
    <Icono>
      <path d="M4 4v16h16" />
      <path d="m8 15 3.5-4 3 2.5L20 7" />
    </Icono>
  );
}

export function IconoCumple() {
  return (
    <Icono>
      <path d="M4 20h16M5 20v-7.5a1.5 1.5 0 0 1 1.5-1.5h11a1.5 1.5 0 0 1 1.5 1.5V20" />
      <path d="M5 15.5c1.2 0 1.8-1 3-1s1.8 1 3 1 1.8-1 3-1 1.8 1 3 1 1.4-.6 2-.9" />
      <path d="M12 11V8M12 5.5c-.8-.8-.8-1.7 0-2.5.8.8.8 1.7 0 2.5Z" />
    </Icono>
  );
}

export function IconoRutina() {
  return (
    <Icono>
      <path d="M8 8v8M16 8v8M8 12h8" />
      <path d="M5 9.5v5M19 9.5v5M2.5 12H5M19 12h2.5" />
    </Icono>
  );
}

// Calendario con una tilde: asistencias.
export function IconoAsistencia() {
  return (
    <Icono>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 9.5h17M8 3v4M16 3v4M9 15l2 2 4-4" />
    </Icono>
  );
}

// Engranaje: configuración.
export function IconoConfiguracion() {
  return (
    <Icono>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2.5v2.6M12 18.9v2.6M21.5 12h-2.6M5.1 12H2.5M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8M18.7 18.7l-1.8-1.8M7.1 7.1 5.3 5.3" />
      <circle cx="12" cy="12" r="6.6" />
    </Icono>
  );
}

// Puerta con flecha hacia afuera: cerrar sesión.
export function IconoSalir() {
  return (
    <Icono>
      <path d="M14 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H14" />
      <path d="M10 12h10.5M17 8.5l3.5 3.5-3.5 3.5" />
    </Icono>
  );
}

// Panel con una columna a la izquierda: achicar o agrandar el menú lateral.
export function IconoPanelLateral() {
  return (
    <Icono>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <path d="M9.5 4v16" />
    </Icono>
  );
}

// Tres rayas: abrir el menú en el celular.
export function IconoMenu() {
  return (
    <Icono>
      <path d="M4 6.5h16M4 12h16M4 17.5h16" />
    </Icono>
  );
}

// Globo de chat, para el aviso por WhatsApp.
export function IconoMensaje() {
  return (
    <Icono>
      <path d="M20.5 11.5a8.5 8.5 0 0 1-12.6 7.4L3.5 20.5l1.6-4.2A8.5 8.5 0 1 1 20.5 11.5Z" />
      <path d="M8.5 10.5h7M8.5 13.5h4" />
    </Icono>
  );
}

// Logo de DV Training (el mismo dibujo que frontend/public/favicon.svg). El fondo
// cambia con el tema: en oscuro el cuadrado es blanco.
// Medio sol, media luna: botón del modo oscuro.
export function IconoTema() {
  return (
    <Icono>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" />
    </Icono>
  );
}

export function Logo() {
  return (
    <svg className="logo" viewBox="100 100 600 600" aria-hidden="true">
      <rect className="logo-fondo" x="100" y="100" width="600" height="600" rx="130" />
      <path className="logo-flecha" d="M210 520l118-110 92 58 158-160M492 298l93 5-5 97" fill="none" strokeWidth="46" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
