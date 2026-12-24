import { useState, type FormEvent, type ReactNode } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { perfilesApi, type DatosPerfil, type Perfil } from "../api/perfiles";
import AccionesFormulario from "../componentes/AccionesFormulario";
import Cargando from "../componentes/Cargando";
import Tarjeta from "../componentes/Tarjeta";
import Volver from "../componentes/Volver";
import { useCarga } from "../hooks/useCarga";
import { useEnvio } from "../hooks/useEnvio";
import { mostrarErrores } from "../utils/errores";

const PERFIL_VACIO: DatosPerfil = { nombre: "", mesesReevaluacion: "" };

const textoMeses = (meses: number) => (meses === 1 ? "Cada 1 mes" : `Cada ${meses} meses`);

function CampoPassword({ valor, onCambiar, errores, autoFocus }: { valor: string; onCambiar: (valor: string) => void; errores?: string[]; autoFocus?: boolean }) {
  return (
    <TextField
      type="password"
      label="Tu contraseña"
      required
      value={valor}
      onChange={(e) => onCambiar(e.target.value)}
      autoComplete="current-password"
      autoFocus={autoFocus}
      {...mostrarErrores(errores)}
    />
  );
}

// Campos arriba (en una fila en la compu) y botones abajo a la derecha.
function FormularioEnFila({ onSubmit, error, columnas, children, botones }: { onSubmit: (evento: FormEvent<HTMLFormElement>) => void; error: string; columnas: string; children: ReactNode; botones: ReactNode }) {
  return (
    <Stack component="form" spacing={2} noValidate onSubmit={onSubmit}>
      {error && <Alert severity="error">{error}</Alert>}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: columnas }, gap: 2 }}>{children}</Box>
      <AccionesFormulario>{botones}</AccionesFormulario>
    </Stack>
  );
}

interface PropsFormulario {
  inicial: DatosPerfil;
  textoBoton: string;
  onGuardar: (datos: DatosPerfil, password: string) => Promise<void>;
  onCancelar?: () => void;
}

function FormularioPerfil({ inicial, textoBoton, onGuardar, onCancelar }: PropsFormulario) {
  const [datos, setDatos] = useState(inicial);
  const [password, setPassword] = useState("");
  const { guardando, error, errores, enviar } = useEnvio();

  return (
    <FormularioEnFila
      error={error}
      columnas="2fr 1fr 1fr"
      onSubmit={(evento) =>
        enviar(evento, async () => {
          await onGuardar(datos, password);
          setDatos(PERFIL_VACIO);
          setPassword("");
        })
      }
      botones={
        <>
          {onCancelar && (
            <Button variant="outlined" onClick={onCancelar}>
              Cancelar
            </Button>
          )}
          <Button type="submit" variant="contained" disabled={guardando} data-no-en-demo>
            {guardando ? "Guardando…" : textoBoton}
          </Button>
        </>
      }
    >
      <TextField
        label="Nombre"
        required
        value={datos.nombre}
        onChange={(e) => setDatos({ ...datos, nombre: e.target.value })}
        placeholder="Ej.: Adultos mayores"
        {...mostrarErrores(errores.nombre)}
      />
      <TextField
        type="number"
        label="Reevaluación cada (meses)"
        required
        value={datos.mesesReevaluacion}
        onChange={(e) => setDatos({ ...datos, mesesReevaluacion: e.target.value })}
        placeholder="Ej.: 3"
        slotProps={{ htmlInput: { inputMode: "numeric", min: 1, max: 24 } }}
        {...mostrarErrores(errores.mesesReevaluacion)}
      />
      <CampoPassword valor={password} onCambiar={setPassword} errores={errores.password} />
    </FormularioEnFila>
  );
}

// Confirmación para eliminar un perfil, en la misma fila: pide la contraseña.
function ConfirmarEliminar({ perfil, onEliminar, onCancelar }: { perfil: Perfil; onEliminar: (password: string) => Promise<void>; onCancelar: () => void }) {
  const [password, setPassword] = useState("");
  const { guardando, error, errores, enviar } = useEnvio();

  return (
    <>
      <Typography sx={{ mb: 2 }}>¿Eliminar el perfil "{perfil.nombre}"?</Typography>
      <FormularioEnFila
        error={error}
        columnas="minmax(0, 20rem)"
        onSubmit={(evento) => enviar(evento, () => onEliminar(password))}
        botones={
          <>
            <Button variant="outlined" onClick={onCancelar}>
              Cancelar
            </Button>
            <Button type="submit" variant="contained" color="error" disabled={guardando}>
              {guardando ? "Eliminando…" : "Eliminar"}
            </Button>
          </>
        }
      >
        <CampoPassword valor={password} onCambiar={setPassword} errores={errores.password} autoFocus />
      </FormularioEnFila>
    </>
  );
}

// Configuración → Perfiles: nombre de cada perfil y cada cuántos meses se reevalúa a sus alumnos.
// Crear, editar y eliminar se confirman con la contraseña.
export default function Perfiles() {
  const { datos: perfiles, error, setError, recargar } = useCarga(() => perfilesApi.listar(), []);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [eliminandoId, setEliminandoId] = useState<number | null>(null);

  async function crear(datos: DatosPerfil, password: string) {
    await perfilesApi.crear(datos, password);
    await recargar();
  }

  async function actualizar(id: number, datos: DatosPerfil, password: string) {
    await perfilesApi.actualizar(id, datos, password);
    setEditandoId(null);
    await recargar();
  }

  async function eliminar(id: number, password: string) {
    await perfilesApi.eliminar(id, password);
    setEliminandoId(null);
    setError("");
    await recargar();
  }

  // Solo se puede eliminar un perfil que no tiene ningún alumno.
  function pedirEliminar(perfil: Perfil) {
    if (perfil.alumnos > 0) {
      const cuantos = perfil.alumnos === 1 ? "1 alumno lo tiene" : `${perfil.alumnos} alumnos lo tienen`;
      setError(`No se puede eliminar "${perfil.nombre}": ${cuantos}. Primero cambiales el perfil desde su ficha.`);
      return;
    }
    setError("");
    setEditandoId(null);
    setEliminandoId(perfil.id);
  }

  return (
    <section>
      <Volver a="/configuracion">Configuración</Volver>
      <Typography variant="h1" sx={{ mb: 2 }}>
        Perfiles
      </Typography>

      <Tarjeta titulo="Nuevo perfil">
        <FormularioPerfil inicial={PERFIL_VACIO} textoBoton="Agregar" onGuardar={crear} />
      </Tarjeta>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {!perfiles ? (
        !error && <Cargando />
      ) : (
        <TableContainer>
          <Table className="tabla">
            <TableHead>
              <TableRow>
                <TableCell>Nombre</TableCell>
                <TableCell>Reevaluación</TableCell>
                <TableCell>Alumnos</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {perfiles.map((perfil) =>
                editandoId === perfil.id ? (
                  <TableRow key={perfil.id}>
                    <TableCell colSpan={4}>
                      <FormularioPerfil
                        inicial={{ nombre: perfil.nombre, mesesReevaluacion: String(perfil.mesesReevaluacion) }}
                        textoBoton="Guardar"
                        onGuardar={(datos, password) => actualizar(perfil.id, datos, password)}
                        onCancelar={() => setEditandoId(null)}
                      />
                    </TableCell>
                  </TableRow>
                ) : eliminandoId === perfil.id ? (
                  <TableRow key={perfil.id}>
                    <TableCell colSpan={4}>
                      <ConfirmarEliminar
                        perfil={perfil}
                        onEliminar={(password) => eliminar(perfil.id, password)}
                        onCancelar={() => setEliminandoId(null)}
                      />
                    </TableCell>
                  </TableRow>
                ) : (
                  <TableRow key={perfil.id} hover>
                    <TableCell>{perfil.nombre}</TableCell>
                    <TableCell>{textoMeses(perfil.mesesReevaluacion)}</TableCell>
                    <TableCell>{perfil.alumnos}</TableCell>
                    <TableCell align="right">
                      <Stack direction="row" sx={{ flexWrap: "wrap", justifyContent: "flex-end", gap: 0.5 }}>
                        <Button
                          size="small"
                          data-no-en-demo
                          onClick={() => {
                            setEliminandoId(null);
                            setEditandoId(perfil.id);
                          }}
                        >
                          Editar
                        </Button>
                        <Button size="small" color="error" data-no-en-demo onClick={() => pedirEliminar(perfil)}>
                          Eliminar
                        </Button>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ),
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      <Typography sx={{ color: "text.secondary", mt: 2 }}>
        Cambiar los meses de un perfil existente, mueve la próxima evaluación de todos los alumnos con ese perfil, contando desde su última
        evaluación.
      </Typography>
    </section>
  );
}
