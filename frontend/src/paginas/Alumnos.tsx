import { useEffect, useState } from "react";
import { Link as RouterLink, useLocation } from "react-router";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Link from "@mui/material/Link";
import MenuItem from "@mui/material/MenuItem";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { alumnosApi, type AlumnoResumen, type FiltrosAlumnos } from "../api/alumnos";
import { perfilesApi } from "../api/perfiles";
import BotonVerTodos from "../componentes/BotonVerTodos";
import Cargando from "../componentes/Cargando";
import Insignia from "../componentes/Insignia";
import PieLista from "../componentes/PieLista";
import Volver from "../componentes/Volver";
import { useCarga } from "../hooks/useCarga";
import { ALUMNOS_POR_LISTA, useListaCorta } from "../hooks/useListaCorta";
import { calcularEdad } from "../utils/formato";
import { nombreCompleto } from "../utils/alumnos";

export default function Alumnos() {
  const desdeInicio = useLocation().state?.desde === "inicio"; // tarjeta "Alumnos activos" de Inicio
  const [filtros, setFiltros] = useState<FiltrosAlumnos>({ buscar: "", estado: "activos", perfilId: "" });
  const { datos: perfiles } = useCarga(() => perfilesApi.listar(), []);
  const [alumnos, setAlumnos] = useState<AlumnoResumen[] | null>(null);
  const [error, setError] = useState("");
  const lista = useListaCorta(alumnos ?? [], ALUMNOS_POR_LISTA);
  const verEstado = filtros.estado === "todos"; // con un solo estado elegido, la columna diría lo mismo en todas las filas

  // Se busca 300 ms después de la última tecla, para no consultar la API con cada letra.
  useEffect(() => {
    let cancelado = false;
    const espera = setTimeout(() => {
      alumnosApi
        .listar(filtros)
        .then((resultado) => {
          if (cancelado) return;
          setAlumnos(resultado);
          setError("");
        })
        .catch((err: Error) => {
          if (!cancelado) setError(err.message);
        });
    }, 300);
    return () => {
      cancelado = true;
      clearTimeout(espera);
    };
  }, [filtros]);

  function cambiarFiltro<K extends keyof FiltrosAlumnos>(clave: K, valor: FiltrosAlumnos[K]) {
    setFiltros((anteriores) => ({ ...anteriores, [clave]: valor }));
  }

  return (
    <section>
      {desdeInicio && <Volver a="/">Inicio</Volver>}
      <Typography variant="h1" sx={{ mb: 1 }}>
        Alumnos
      </Typography>

      {/* Buscador a todo lo ancho y los dos filtros al lado; en el celular, uno debajo del otro. */}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "1fr auto auto" }, gap: 1, mb: 2 }}>
        <TextField
          type="search"
          placeholder="Buscar por nombre, apellido o DNI"
          value={filtros.buscar}
          onChange={(e) => cambiarFiltro("buscar", e.target.value)}
          slotProps={{ htmlInput: { "aria-label": "Buscar" } }}
        />
        <TextField
          select
          value={filtros.estado}
          onChange={(e) => cambiarFiltro("estado", e.target.value as FiltrosAlumnos["estado"])}
          slotProps={{ select: { inputProps: { "aria-label": "Estado" } } }}
        >
          <MenuItem value="activos">Activos</MenuItem>
          <MenuItem value="inactivos">Inactivos</MenuItem>
          <MenuItem value="todos">Todos</MenuItem>
        </TextField>
        <TextField
          select
          value={filtros.perfilId}
          onChange={(e) => cambiarFiltro("perfilId", e.target.value)}
          slotProps={{ select: { displayEmpty: true, inputProps: { "aria-label": "Perfil" } } }}
        >
          <MenuItem value="">Todos los perfiles</MenuItem>
          {perfiles?.map((perfil) => (
            <MenuItem key={perfil.id} value={String(perfil.id)}>
              {perfil.nombre}
            </MenuItem>
          ))}
        </TextField>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {alumnos === null ? (
        !error && <Cargando />
      ) : alumnos.length === 0 ? (
        <Typography sx={{ color: "text.secondary", mb: 2 }}>No hay alumnos que coincidan con la búsqueda.</Typography>
      ) : (
        <>
          {/* "tabla": en el celular cada fila se ve como una ficha, y un clic en la fila abre el alumno (ver Layout). */}
          <TableContainer>
            <Table className="tabla">
              <TableHead>
                <TableRow>
                  <TableCell>Alumno</TableCell>
                  <TableCell>Edad</TableCell>
                  <TableCell>Perfil</TableCell>
                  <TableCell>Teléfono</TableCell>
                  {verEstado && <TableCell>Estado</TableCell>}
                </TableRow>
              </TableHead>
              <TableBody>
                {lista.visibles.map((alumno) => (
                  <TableRow key={alumno.id} hover>
                    <TableCell>
                      <Link component={RouterLink} to={`/alumnos/${alumno.id}`} className="enlace-fila">
                        {nombreCompleto(alumno)}
                      </Link>
                    </TableCell>
                    <TableCell>{calcularEdad(alumno.fechaNacimiento)}</TableCell>
                    <TableCell>{alumno.perfil.nombre}</TableCell>
                    <TableCell>{alumno.telefono}</TableCell>
                    {verEstado && (
                      <TableCell>
                        <Insignia tono={alumno.activo ? "ok" : "neutro"}>{alumno.activo ? "Activo" : "Inactivo"}</Insignia>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <BotonVerTodos lista={lista} textoCerrar="Ver menos" />
        </>
      )}

      {/* Debajo de la lista: el total a la izquierda y "Nuevo alumno" a la derecha. */}
      <PieLista texto={alumnos && alumnos.length > 0 && `${alumnos.length} ${alumnos.length === 1 ? "alumno" : "alumnos"}`}>
        <Button variant="contained" component={RouterLink} to="/alumnos/nuevo">
          Nuevo alumno
        </Button>
      </PieLista>
    </section>
  );
}
