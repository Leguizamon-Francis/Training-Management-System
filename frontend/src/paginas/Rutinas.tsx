import { useState } from "react";
import { Link as RouterLink, useLocation, useNavigate, useSearchParams } from "react-router";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Link from "@mui/material/Link";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { rutinasApi, type Rutina } from "../api/rutinas";
import AccionesFormulario from "../componentes/AccionesFormulario";
import BotonVerTodos from "../componentes/BotonVerTodos";
import Cargando from "../componentes/Cargando";
import Desplegable from "../componentes/Desplegable";
import ListaRutinas from "../componentes/ListaRutinas";
import OpcionesModelo from "../componentes/OpcionesModelo";
import PieLista from "../componentes/PieLista";
import Tarjeta from "../componentes/Tarjeta";
import Volver from "../componentes/Volver";
import { useCarga } from "../hooks/useCarga";
import { ALUMNOS_POR_LISTA, useListaCorta } from "../hooks/useListaCorta";
import { coincideBusqueda, formatearFecha, formatearFechaHora } from "../utils/formato";
import { useConfirmar } from "../componentes/Confirmar";
import { nombreCompleto } from "../utils/alumnos";

// Lista de alumnos activos: al entrar a uno se ven sus rutinas y se crea una nueva. Abajo, las rutinas sin alumno.
// Con ?nueva=1 (botón "Nueva rutina"), al elegir el alumno ya se ofrecen los modelos; también se puede armar
// una sin alumno con el botón "Rutina sin datos de alumno".
export default function Rutinas() {
  const confirmar = useConfirmar();
  const { datos: alumnos, error } = useCarga(() => rutinasApi.alumnos(), []);
  const { datos: sueltas, error: errorSueltas, setError: setErrorSueltas, recargar } = useCarga(() => rutinasApi.sueltas(), []);
  const [buscar, setBuscar] = useState("");
  const nueva = useSearchParams()[0].has("nueva");
  const [sinAlumno, setSinAlumno] = useState(false); // eligiendo el modelo de una rutina sin alumno
  const origen = useLocation().state;
  const desdeInicio = origen?.desde === "inicio";
  const navigate = useNavigate();

  const visibles = alumnos?.filter((a) => coincideBusqueda(`${a.nombre} ${a.apellido}`, buscar)) ?? [];

  const lista = useListaCorta(visibles, ALUMNOS_POR_LISTA);
  const listaSueltas = useListaCorta(sueltas ?? [], 3);

  async function eliminar(rutina: Rutina) {
    const fecha = formatearFechaHora(rutina.creadoEn).slice(0, 10);
    const si = await confirmar({
      titulo: "¿Eliminar la rutina?",
      mensaje: `Rutina creada el ${fecha}. No se puede deshacer.`,
      textoConfirmar: "Eliminar",
      peligro: true,
    });
    if (!si) return;
    try {
      await rutinasApi.eliminar(rutina.id);
      await recargar();
    } catch (err) {
      setErrorSueltas(err instanceof Error ? err.message : "No se pudo eliminar la rutina");
    }
  }

  return (
    <section>
      {desdeInicio && <Volver a="/">Inicio</Volver>}
      <Typography variant="h1" sx={{ mb: 1 }}>
        {nueva ? "Nueva rutina" : "Rutinas"}
      </Typography>
      <Typography sx={{ color: "text.secondary", mb: 2 }}>
        {nueva ? "Seleccioná el alumno para el que vas a hacer la rutina." : "Seleccioná un alumno para ver sus rutinas o hacer una nueva."}
      </Typography>

      <TextField
        type="search"
        placeholder="Buscar alumno"
        value={buscar}
        onChange={(e) => setBuscar(e.target.value)}
        slotProps={{ htmlInput: { "aria-label": "Buscar alumno" } }}
        sx={{ width: "100%", maxWidth: "26.25rem", mb: 2 }}
      />

      {alumnos === null ? (
        <Cargando error={error} />
      ) : visibles.length === 0 ? (
        <Typography sx={{ color: "text.secondary", mb: 2 }}>No hay alumnos que coincidan.</Typography>
      ) : (
        <>
          <TableContainer>
            <Table className="tabla">
              <TableHead>
                <TableRow>
                  <TableCell>Alumno</TableCell>
                  <TableCell className="numero">Rutinas</TableCell>
                  <TableCell>Última rutina</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {lista.visibles.map((alumno) => (
                  <TableRow key={alumno.id} hover>
                    <TableCell>
                      <Link
                        component={RouterLink}
                        to={`/rutinas/${alumno.id}${nueva ? "?nueva=1" : ""}`}
                        state={desdeInicio ? { desde: "inicio" } : undefined}
                        className="enlace-fila"
                      >
                        {nombreCompleto(alumno)}
                      </Link>
                    </TableCell>
                    <TableCell className="numero">{alumno.cantidad}</TableCell>
                    <TableCell className="sin-salto">
                      {alumno.ultimaRutina ? formatearFecha(alumno.ultimaRutina) : <Box component="span" sx={{ color: "text.secondary" }}>—</Box>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <BotonVerTodos lista={lista} textoCerrar="Ver menos" />
        </>
      )}

      {/* Debajo de la lista. Con "Rutina sin datos de alumno", la elección del modelo se abre acá mismo. */}
      {!sinAlumno && (
        <PieLista>
          {nueva ? (
            <>
              {/* Sin confirmación: todavía no se cargó nada. Vuelve a donde se tocó "Nueva rutina". */}
              <Button variant="outlined" component={RouterLink} to={desdeInicio ? "/" : "/rutinas"}>
                Cancelar
              </Button>
              <Button variant="outlined" onClick={() => setSinAlumno(true)}>
                Rutina sin datos de alumno
              </Button>
            </>
          ) : (
            <Button variant="contained" component={RouterLink} to="/rutinas?nueva=1">
              Nueva rutina
            </Button>
          )}
        </PieLista>
      )}

      {sinAlumno && (
        <Tarjeta titulo="Rutina sin datos de alumno">
          <Typography sx={{ color: "text.secondary", mb: 2 }}>Elegí el modelo. La rutina queda guardada en "Rutinas sin alumno".</Typography>
          <OpcionesModelo onElegir={(tipo) => navigate(`/rutinas/sin-alumno/nueva?tipo=${tipo}`, { state: origen })} />
          <AccionesFormulario>
            <Button variant="outlined" onClick={() => setSinAlumno(false)}>
              Cancelar
            </Button>
          </AccionesFormulario>
        </Tarjeta>
      )}

      {!nueva && sueltas && sueltas.length > 0 && (
        <Desplegable titulo={`Rutinas sin alumno (${sueltas.length})`}>
          {errorSueltas && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {errorSueltas}
            </Alert>
          )}
          <ListaRutinas rutinas={listaSueltas.visibles} alumno={null} onEliminar={eliminar} />
          <BotonVerTodos lista={listaSueltas} femenino textoCerrar="Ver menos" />
        </Desplegable>
      )}
    </section>
  );
}
