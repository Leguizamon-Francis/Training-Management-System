import { useState, type FormEvent } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { alumnosApi, type AlumnoResumen } from "../api/alumnos";
import AccionesFormulario from "../componentes/AccionesFormulario";
import BotonVerTodos from "../componentes/BotonVerTodos";
import Cargando from "../componentes/Cargando";
import Insignia from "../componentes/Insignia";
import Tarjeta from "../componentes/Tarjeta";
import Volver from "../componentes/Volver";
import { useCarga } from "../hooks/useCarga";
import { useEnvio } from "../hooks/useEnvio";
import { ALUMNOS_POR_LISTA, useListaCorta } from "../hooks/useListaCorta";
import { mostrarErrores } from "../utils/errores";
import { coincideBusqueda } from "../utils/formato";
import { nombreCompleto } from "../utils/alumnos";

interface PropsConfirmacion {
  alumno: AlumnoResumen;
  onEliminado: () => void;
  onCancelar: () => void;
}

// Pide la contraseña antes de borrar: no se puede deshacer.
function Confirmacion({ alumno, onEliminado, onCancelar }: PropsConfirmacion) {
  const [password, setPassword] = useState("");
  const { guardando, error, errores, enviar } = useEnvio("No se pudo eliminar el alumno");

  function eliminar(evento: FormEvent<HTMLFormElement>) {
    return enviar(evento, async () => {
      await alumnosApi.eliminar(alumno.id, password);
      onEliminado();
    });
  }

  return (
    <Tarjeta titulo={`¿Eliminar a ${nombreCompleto(alumno)}?`}>
      <Stack component="form" spacing={2} onSubmit={eliminar} noValidate>
        <Alert severity="warning">
          Se borran para siempre su ficha, anotaciones, evaluaciones, rutinas, asistencias, cuotas, pagos e historial. Sus pagos dejan de contar en
          el reporte de ingresos. No se puede deshacer.
        </Alert>
        {error && !errores.password && <Alert severity="error">{error}</Alert>}
        <TextField
          type="password"
          label="Tu contraseña"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          autoFocus
          sx={{ maxWidth: { sm: "20rem" } }}
          {...mostrarErrores(errores.password)}
        />
        <AccionesFormulario>
          <Button variant="outlined" onClick={onCancelar} disabled={guardando}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" color="error" disabled={guardando}>
            {guardando ? "Eliminando…" : "Eliminar definitivamente"}
          </Button>
        </AccionesFormulario>
      </Stack>
    </Tarjeta>
  );
}

// Eliminación permanente de un alumno. Para que deje de venir alcanza con darlo de baja desde su ficha.
export default function EliminarAlumno() {
  const { datos: alumnos, error, recargar } = useCarga(() => alumnosApi.listar({ buscar: "", estado: "todos", perfilId: "" }), []);
  const [buscar, setBuscar] = useState("");
  const [seleccionado, setSeleccionado] = useState<AlumnoResumen | null>(null);
  const [mensaje, setMensaje] = useState("");

  const visibles = alumnos?.filter((a) => coincideBusqueda(`${a.nombre} ${a.apellido} ${a.dni}`, buscar)) ?? [];
  const lista = useListaCorta(visibles, ALUMNOS_POR_LISTA);

  async function eliminado() {
    if (!seleccionado) return;
    setMensaje(`${nombreCompleto(seleccionado)} y todos sus datos se eliminaron.`);
    setSeleccionado(null);
    await recargar();
  }

  function elegir(alumno: AlumnoResumen) {
    setMensaje("");
    setSeleccionado(alumno);
  }

  if (!alumnos) return <Cargando error={error} />;

  return (
    <section>
      <Volver a="/configuracion">Configuración</Volver>
      <Typography variant="h1">Eliminar alumno</Typography>
      <Typography sx={{ color: "text.secondary", mb: 2 }}>
        Elegí el alumno. Si solo dejó de venir, conviene darlo de baja desde su ficha: así se conservan sus datos.
      </Typography>

      {mensaje && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {mensaje}
        </Alert>
      )}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {seleccionado ? (
        <Confirmacion key={seleccionado.id} alumno={seleccionado} onEliminado={eliminado} onCancelar={() => setSeleccionado(null)} />
      ) : (
        <>
          <TextField
            type="search"
            placeholder="Buscar por nombre, apellido o DNI"
            value={buscar}
            onChange={(e) => setBuscar(e.target.value)}
            slotProps={{ htmlInput: { "aria-label": "Buscar alumno" } }}
            sx={{ width: "100%", maxWidth: "26.25rem", mb: 2 }}
          />
          {visibles.length === 0 ? (
            <Typography sx={{ color: "text.secondary" }}>No hay alumnos que coincidan.</Typography>
          ) : (
            <>
              <List disablePadding sx={{ display: "grid", gap: 1 }}>
                {lista.visibles.map((alumno) => (
                  <ListItemButton
                    key={alumno.id}
                    data-no-en-demo
                    onClick={() => elegir(alumno)}
                    sx={{
                      justifyContent: "space-between",
                      gap: 2,
                      py: 1.5,
                      px: 2,
                      border: 2,
                      borderColor: "divider",
                      borderRadius: "var(--radio)",
                      bgcolor: "background.paper",
                      transition: "border-color 0.15s",
                      "&:hover": { borderColor: "error.main", bgcolor: "background.paper" },
                    }}
                  >
                    <span>
                      {nombreCompleto(alumno)}
                    </span>
                    {!alumno.activo && <Insignia>Inactivo</Insignia>}
                  </ListItemButton>
                ))}
              </List>
              <BotonVerTodos lista={lista} textoCerrar="Ver menos" />
            </>
          )}
        </>
      )}
    </section>
  );
}
