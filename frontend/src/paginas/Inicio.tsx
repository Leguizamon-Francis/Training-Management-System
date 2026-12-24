import { useState, type ReactNode } from "react";
import { Link as RouterLink } from "react-router";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { panelApi, type FilaPanel, type Panel } from "../api/panel";
import AlumnoDestacado from "../componentes/AlumnoDestacado";
import Cargando from "../componentes/Cargando";
import { IconoAlumnos, IconoCuota, IconoCumple, IconoEvaluacion, IconoRutina } from "../componentes/Iconos";
import ListaNombres from "../componentes/ListaNombres";
import { useSesion } from "../componentes/Sesion";
import TarjetaIndicador from "../componentes/TarjetaIndicador";
import { useCarga } from "../hooks/useCarga";
import { formatearFecha, hoyComoTexto, nombreDelMes } from "../utils/formato";
import { nombreCompleto } from "../utils/alumnos";

type ListaPanel = "cuotasPorVencer" | "evaluacionesProximas" | "rutinasPorCambiar";

// Las tarjetas que abren una lista: cada nombre lleva a la pantalla donde se resuelve.
const LISTAS: { clave: ListaPanel; etiqueta: string; icono: ReactNode; textoFecha: string; vacio: string; ruta: (id: number) => string }[] = [
  {
    clave: "cuotasPorVencer",
    etiqueta: "Cuotas por vencer (7 días)",
    icono: <IconoCuota />,
    textoFecha: "Vence el",
    vacio: "No hay cuotas por vencer.",
    ruta: (id) => `/membresias/alumnos/${id}`,
  },
  {
    clave: "evaluacionesProximas",
    etiqueta: "Próximas evaluaciones (7 días)",
    icono: <IconoEvaluacion />,
    textoFecha: "Evaluar el",
    vacio: "No hay evaluaciones próximas.",
    ruta: (id) => `/evaluaciones/alumnos/${id}`,
  },
  {
    clave: "rutinasPorCambiar",
    etiqueta: "Rutinas por cambiar (7 días)",
    icono: <IconoRutina />,
    textoFecha: "Hasta el",
    vacio: "No hay rutinas por cambiar.",
    ruta: (id) => `/rutinas/${id}`,
  },
];

// Inicio: 4 tarjetas por fila (2 en el celular), todas del mismo ancho; la de cumpleaños, sola en la fila de abajo
// y centrada.
const ANCHO_TARJETA = { flex: { xs: "0 0 calc((100% - 1.5 * 0.5rem) / 2)", md: "0 0 calc((100% - 3 * 0.75rem) / 4)" }, minWidth: 0 };

function ListaAlumnos({ filas, lista }: { filas: FilaPanel[]; lista: (typeof LISTAS)[number] }) {
  return (
    <Card sx={{ mb: 2 }}>
      <CardContent>
        <Typography variant="h2" sx={{ mb: 2 }}>
          {lista.etiqueta}
        </Typography>
        {filas.length === 0 ? (
          <Typography sx={{ color: "text.secondary" }}>{lista.vacio}</Typography>
        ) : (
          <ListaNombres
            filas={filas.map((fila) => ({
              clave: fila.id,
              a: lista.ruta(fila.id),
              nombre: `${nombreCompleto(fila)}`,
              detalle: `${lista.textoFecha} ${formatearFecha(fila.fecha)}`,
            }))}
          />
        )}
      </CardContent>
    </Card>
  );
}

// Cumpleaños de lunes a domingo, en una tarjeta del tamaño de las de arriba (solo si alguien cumple esa semana):
// el nombre lleva a la ficha y el de hoy se destaca.
function Cumpleanios({ alumnos }: { alumnos: Panel["cumpleanios"] }) {
  const hoy = hoyComoTexto();
  return (
    <TarjetaIndicador icono={<IconoCumple />} etiqueta="Cumplen años esta semana">
      <Stack component="ul" spacing={1} sx={{ m: 0, mt: 0.5, p: 0, listStyle: "none" }}>
        {alumnos.map((alumno) => {
          const esHoy = alumno.fecha === hoy;
          return (
            <li key={alumno.id}>
              <Link component={RouterLink} to={`/alumnos/${alumno.id}`} underline="hover" sx={{ display: "block" }}>
                {nombreCompleto(alumno)}
              </Link>
              <Typography component="span" sx={{ fontSize: "0.9rem", ...(esHoy ? { color: "primary.main", fontWeight: 700 } : { color: "text.secondary" }) }}>
                {esHoy ? "¡Hoy!" : diaDeLaSemana(alumno.fecha)} {formatearFecha(alumno.fecha).slice(0, 5)} · cumple {alumno.edad}
              </Typography>
            </li>
          );
        })}
      </Stack>
    </TarjetaIndicador>
  );
}

// "Jueves" (con mayúscula: el navegador lo da en minúscula).
function diaDeLaSemana(fecha: string) {
  const dia = new Date(`${fecha}T12:00:00`).toLocaleDateString("es-AR", { weekday: "long" });
  return dia.charAt(0).toUpperCase() + dia.slice(1);
}

function Indicadores({ panel }: { panel: Panel }) {
  const [abierta, setAbierta] = useState<ListaPanel | null>(null);
  const listaAbierta = LISTAS.find((lista) => lista.clave === abierta);

  return (
    <>
      <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 1.5, mt: 1, mb: 2 }}>
        <Box sx={ANCHO_TARJETA}>
          <TarjetaIndicador icono={<IconoAlumnos />} etiqueta="Alumnos activos" valor={panel.alumnosActivos} a="/alumnos" state={{ desde: "inicio" }} />
        </Box>
        {LISTAS.map(({ clave, etiqueta, icono }) => (
          <Box key={clave} sx={ANCHO_TARJETA}>
            <TarjetaIndicador
              icono={icono}
              etiqueta={etiqueta}
              valor={panel[clave].length}
              activo={abierta === clave}
              onClick={() => setAbierta(abierta === clave ? null : clave)}
            />
          </Box>
        ))}
        {/* Solo las semanas en que alguien cumple años. */}
        {panel.cumpleanios.length > 0 && (
          <Box sx={ANCHO_TARJETA}>
            <Cumpleanios alumnos={panel.cumpleanios} />
          </Box>
        )}
      </Box>
      {listaAbierta && <ListaAlumnos filas={panel[listaAbierta.clave]} lista={listaAbierta} />}
      {panel.destacadoMes && <AlumnoDestacado periodo={nombreDelMes(hoyComoTexto().slice(0, 7))} destacado={panel.destacadoMes} />}
      {panel.destacadoAnio && <AlumnoDestacado periodo={`año ${hoyComoTexto().slice(0, 4)}`} destacado={panel.destacadoAnio} />}
    </>
  );
}

// Accesos rápidos: en la compu, anchos y bien separados de las tarjetas; en el celular, más bajos y con
// Registrar asistencia primero (es lo que más se usa).
const BOTON_ACCESO = {
  minWidth: { xs: 0, md: "14rem" },
  flex: { xs: "1 1 auto", md: "0 0 auto" },
  py: { xs: 1.25, md: 2 },
};

// Pantalla de Inicio: arriba los números del día (cada tarjeta muestra quiénes son) y abajo los accesos rápidos.
export default function Inicio() {
  const { usuario } = useSesion();
  const { datos: panel, error } = useCarga(() => panelApi.obtener(), []);

  const hoy = new Date().toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" });

  return (
    <section>
      {/* Saludo y fecha en una línea; las tarjetas, un poco más abajo que en el resto de las pantallas. */}
      <Stack
        direction="row"
        sx={{ flexWrap: "wrap", justifyContent: "space-between", alignItems: "baseline", gap: "0.5rem 1rem", mb: { xs: 3, md: 5.5 } }}
      >
        <Typography variant="h1">Hola, {usuario?.nombre}</Typography>
        <Typography sx={{ color: "text.secondary", "&::first-letter": { textTransform: "uppercase" } }}>{hoy}</Typography>
      </Stack>

      {panel ? <Indicadores panel={panel} /> : <Cargando error={error} />}

      <Stack direction="row" sx={{ flexWrap: "wrap", justifyContent: "center", gap: { xs: 1, md: "0.75rem 1.5rem" }, mt: { xs: 2, md: 10.25 } }}>
        <Button variant="contained" component={RouterLink} to="/alumnos/nuevo" state={{ desde: "inicio" }} sx={BOTON_ACCESO}>
          Nuevo alumno
        </Button>
        <Button
          variant="contained"
          component={RouterLink}
          to="/asistencias/registrar"
          state={{ desde: "inicio" }}
          sx={{ ...BOTON_ACCESO, order: { xs: -1, md: 0 } }}
        >
          Registrar asistencia
        </Button>
        <Button variant="contained" component={RouterLink} to="/rutinas?nueva=1" state={{ desde: "inicio" }} sx={BOTON_ACCESO}>
          Nueva rutina
        </Button>
      </Stack>
    </section>
  );
}
