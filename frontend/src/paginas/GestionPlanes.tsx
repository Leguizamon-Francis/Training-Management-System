import { useState, type FormEvent } from "react";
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
import { ErrorApi } from "../api/cliente";
import { planesApi, type Plan } from "../api/planes";
import AccionesFormulario from "../componentes/AccionesFormulario";
import EncabezadoPagina from "../componentes/EncabezadoPagina";
import Insignia from "../componentes/Insignia";
import Tarjeta from "../componentes/Tarjeta";
import Volver from "../componentes/Volver";
import { useConfirmar } from "../componentes/Confirmar";
import { useCarga } from "../hooks/useCarga";
import { useEnvio } from "../hooks/useEnvio";
import { formatearMoneda } from "../utils/formato";
import { importeParaEditar } from "../utils/pagos";

interface PropsEdicion {
  plan: Plan;
  onGuardado: () => void;
  onCancelar: () => void;
}

// Un campo y sus botones, dentro de la fila de la tabla (para cambiar el precio o el nombre). En el celular, el campo
// a todo el ancho y los botones debajo, a la derecha.
function EdicionEnFila(props: {
  valor: string;
  onCambio: (valor: string) => void;
  onEnviar: () => Promise<void>;
  onCancelar: () => void;
  ayuda: string;
  ancho: string;
  decimal?: boolean;
  placeholder?: string;
  error: string;
}) {
  const [guardando, setGuardando] = useState(false);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setGuardando(true);
    try {
      await props.onEnviar();
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Stack component="form" direction="row" onSubmit={enviar} noValidate sx={{ flexWrap: "wrap", alignItems: "flex-start", justifyContent: "flex-end", gap: 1 }}>
      <TextField
        value={props.valor}
        onChange={(e) => props.onCambio(e.target.value)}
        placeholder={props.placeholder}
        autoFocus
        error={Boolean(props.error)}
        helperText={props.error || undefined}
        slotProps={{ htmlInput: { "aria-label": props.ayuda, maxLength: 60, ...(props.decimal && { inputMode: "decimal" }) } }}
        sx={{ width: { xs: "100%", sm: props.ancho }, mr: { sm: "auto" } }}
      />
      <Button variant="outlined" onClick={props.onCancelar}>
        Cancelar
      </Button>
      <Button type="submit" variant="contained" disabled={guardando}>
        {guardando ? "Guardando…" : "Guardar"}
      </Button>
    </Stack>
  );
}

// Precio de una membresía, editado en su fila.
function EdicionPrecio({ plan, onGuardado, onCancelar }: PropsEdicion) {
  const [precio, setPrecio] = useState(Number(plan.precioMensual) > 0 ? importeParaEditar(plan.precioMensual) : "");
  const [error, setError] = useState("");

  async function guardar() {
    setError("");
    try {
      await planesApi.actualizarPrecio(plan.id, precio);
      onGuardado();
    } catch (err) {
      setError(err instanceof ErrorApi ? (err.campos.precioMensual?.[0] ?? err.message) : "No se pudo guardar");
    }
  }

  return (
    <EdicionEnFila
      valor={precio}
      onCambio={setPrecio}
      onEnviar={guardar}
      onCancelar={onCancelar}
      ayuda={`Precio mensual de ${plan.nombre}`}
      ancho="10rem"
      decimal
      placeholder="Ej.: 25.000"
      error={error}
    />
  );
}

// Nombre de una membresía, editado en su fila.
function EdicionNombre({ plan, onGuardado, onCancelar }: PropsEdicion) {
  const [nombre, setNombre] = useState(plan.nombre);
  const [error, setError] = useState("");

  async function guardar() {
    setError("");
    try {
      await planesApi.cambiarNombre(plan.id, nombre);
      onGuardado();
    } catch (err) {
      setError(err instanceof ErrorApi ? (err.campos.nombre?.[0] ?? err.message) : "No se pudo guardar");
    }
  }

  return <EdicionEnFila valor={nombre} onCambio={setNombre} onEnviar={guardar} onCancelar={onCancelar} ayuda="Nuevo nombre" ancho="18rem" error={error} />;
}

// Formulario para agregar una membresía: nombre y precio mensual.
function NuevaMembresia({ onGuardado, onCancelar }: { onGuardado: () => Promise<void>; onCancelar: () => void }) {
  const [nombre, setNombre] = useState("");
  const [precio, setPrecio] = useState("");
  const { guardando, error, erroresDe, enviar } = useEnvio();


  function guardar(evento: FormEvent<HTMLFormElement>) {
    return enviar(evento, async () => {
      await planesApi.crear(nombre, precio);
      await onGuardado();
    });
  }

  return (
    <Tarjeta titulo="Nueva membresía">
      <Stack component="form" spacing={2} onSubmit={guardar} noValidate>
        {error && <Alert severity="error">{error}</Alert>}
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "2fr 1fr" }, gap: 2 }}>
          <TextField
            label="Nombre"
            required
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej.: Pase libre"
            autoFocus
            slotProps={{ htmlInput: { maxLength: 60 } }}
            {...erroresDe("nombre")}
          />
          <TextField
            label="Precio mensual"
            required
            value={precio}
            onChange={(e) => setPrecio(e.target.value)}
            placeholder="Ej.: 25.000"
            slotProps={{ htmlInput: { inputMode: "decimal" } }}
            {...erroresDe("precioMensual")}
          />
        </Box>
        <AccionesFormulario>
          <Button variant="outlined" onClick={onCancelar}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" disabled={guardando}>
            {guardando ? "Guardando…" : "Agregar"}
          </Button>
        </AccionesFormulario>
      </Stack>
    </Tarjeta>
  );
}

// Membresías → "Configurar membresías": precio y nombre de cada membresía, alta de membresías nuevas y baja de las
// agregadas que nadie usa (las 4 iniciales no se eliminan).
export default function GestionPlanes() {
  const { datos: planes, error, setError, recargar } = useCarga(() => planesApi.listar(), []);
  const [editando, setEditando] = useState<{ id: number; campo: "precio" | "nombre" } | null>(null);
  const [agregando, setAgregando] = useState(false);
  const confirmar = useConfirmar();

  function editar(id: number, campo: "precio" | "nombre") {
    setError("");
    setEditando({ id, campo });
  }

  // Si alguien la usa, el servidor responde por qué no se puede y se muestra ese mensaje.
  async function eliminar(plan: Plan) {
    setError("");
    if (
      plan.eliminable &&
      !(await confirmar({ titulo: `¿Eliminar la membresía "${plan.nombre}"?`, mensaje: "No se puede deshacer.", textoConfirmar: "Eliminar", peligro: true }))
    ) {
      return;
    }
    try {
      await planesApi.eliminar(plan.id);
      await recargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar");
    }
  }

  async function agregada() {
    setAgregando(false);
    await recargar();
  }

  async function guardado() {
    setEditando(null);
    await recargar();
  }

  return (
    <section>
      <Volver a="/membresias">Membresías</Volver>
      <EncabezadoPagina titulo="Configurar membresías">
        {!agregando && (
          <Button variant="contained" onClick={() => setAgregando(true)}>
            + Agregar membresía
          </Button>
        )}
      </EncabezadoPagina>
      <Typography sx={{ color: "text.secondary", mb: 2 }}>
        Precio mensual de cada membresía. Es el importe que se propone al cobrar la cuota (se puede cambiar en cada pago). Cambiar un precio no
        modifica las cuotas ya cobradas. Las membresías agregadas se pueden eliminar mientras ningún alumno la tenga ni haya cuotas cobradas con
        ella.
      </Typography>

      {agregando && <NuevaMembresia onGuardado={agregada} onCancelar={() => setAgregando(false)} />}

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {planes && (
        <TableContainer>
          <Table className="tabla">
            <TableHead>
              <TableRow>
                <TableCell>Membresía</TableCell>
                <TableCell>Precio mensual</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {planes.map((plan) => {
                const edicion = editando?.id === plan.id ? editando.campo : null;
                return (
                  <TableRow key={plan.id} hover={!edicion}>
                    {/* El nombre se edita en la celda de la membresía (en el celular queda bajo la etiqueta "Membresía"). */}
                    {edicion === "nombre" ? (
                      <TableCell colSpan={3}>
                        <EdicionNombre plan={plan} onGuardado={guardado} onCancelar={() => setEditando(null)} />
                      </TableCell>
                    ) : (
                      <TableCell>
                        <strong>{plan.nombre}</strong>
                      </TableCell>
                    )}
                    {edicion === "precio" && (
                      <TableCell colSpan={2}>
                        <EdicionPrecio plan={plan} onGuardado={guardado} onCancelar={() => setEditando(null)} />
                      </TableCell>
                    )}
                    {!edicion && (
                      <>
                        <TableCell className="sin-salto">
                          {Number(plan.precioMensual) > 0 ? formatearMoneda(plan.precioMensual) : <Insignia tono="aviso">Sin precio definido</Insignia>}
                        </TableCell>
                        <TableCell align="right">
                          <Stack direction="row" sx={{ flexWrap: "wrap", justifyContent: "flex-end", gap: 0.5 }}>
                            <Button size="small" onClick={() => editar(plan.id, "precio")}>
                              {Number(plan.precioMensual) > 0 ? "Cambiar precio" : "Definir precio"}
                            </Button>
                            <Button size="small" onClick={() => editar(plan.id, "nombre")}>
                              Cambiar nombre
                            </Button>
                            {plan.modalidad === null && (
                              <Button size="small" color="error" onClick={() => eliminar(plan)}>
                                Eliminar
                              </Button>
                            )}
                          </Stack>
                        </TableCell>
                      </>
                    )}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </section>
  );
}
