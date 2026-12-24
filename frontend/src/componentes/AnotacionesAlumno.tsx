import { useState, type FormEvent } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { anotacionesApi, type Anotacion, type DatosAnotacion, type TipoAnotacion } from "../api/anotaciones";
import { useCarga } from "../hooks/useCarga";
import { useEnvio } from "../hooks/useEnvio";
import { useListaCorta } from "../hooks/useListaCorta";
import { ETIQUETAS_TIPO_ANOTACION } from "../utils/anotaciones";
import { formatearFecha, hoyComoTexto } from "../utils/formato";
import BotonVerTodos from "./BotonVerTodos";
import CampoFecha from "./CampoFecha";
import Cargando from "./Cargando";
import Desplegable from "./Desplegable";
import Insignia from "./Insignia";
import { useConfirmar } from "./Confirmar";

// Caracteres del detalle que se muestran antes de "Ver más".
const LARGO_RESUMEN = 60;

function anotacionVacia(): DatosAnotacion {
  return { fecha: hoyComoTexto(), tipo: "OBSERVACION", detalle: "", motivo: "" };
}

// El campo "motivo" ya no se carga ni se muestra, pero las anotaciones viejas que lo tienen
// lo conservan (viaja sin cambios al editar).
function datosDesdeAnotacion(anotacion: Anotacion): DatosAnotacion {
  return {
    fecha: anotacion.fecha.slice(0, 10),
    tipo: anotacion.tipo,
    detalle: anotacion.detalle,
    motivo: anotacion.motivo ?? "",
  };
}

interface PropsFormulario {
  inicial: DatosAnotacion;
  textoBoton: string;
  onGuardar: (datos: DatosAnotacion) => Promise<void>;
  onCancelar?: () => void;
}

// Se usa para cargar una anotación nueva y para editar una existente.
function FormularioAnotacion({ inicial, textoBoton, onGuardar, onCancelar }: PropsFormulario) {
  const [datos, setDatos] = useState(inicial);
  const { guardando, error, errores, erroresDe, enviar } = useEnvio();

  function cambiar(campo: keyof DatosAnotacion, valor: string) {
    setDatos((anteriores) => ({ ...anteriores, [campo]: valor }));
  }


  function guardar(evento: FormEvent<HTMLFormElement>) {
    return enviar(evento, async () => {
      await onGuardar(datos);
      setDatos(anotacionVacia()); // al cargar una nueva, el formulario queda limpio para la siguiente
    });
  }

  return (
    <Stack component="form" spacing={2} onSubmit={guardar} noValidate>
      {error && <Alert severity="error">{error}</Alert>}
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(16.25rem, 100%), 1fr))", gap: 2 }}>
        <CampoFecha
          etiqueta="Fecha"
          obligatorio
          valor={datos.fecha}
          onCambio={(valor) => cambiar("fecha", valor)}
          max={hoyComoTexto()}
          error={Boolean(errores.fecha?.length)}
          ayuda={errores.fecha?.join(" ")}
        />
        <TextField select label="Tipo" required value={datos.tipo} onChange={(e) => cambiar("tipo", e.target.value)} {...erroresDe("tipo")}>
          {Object.entries(ETIQUETAS_TIPO_ANOTACION).map(([valor, etiqueta]) => (
            <MenuItem key={valor} value={valor}>
              {etiqueta}
            </MenuItem>
          ))}
        </TextField>
      </Box>
      <TextField
        label="Detalle"
        required
        multiline
        minRows={3}
        value={datos.detalle}
        onChange={(e) => cambiar("detalle", e.target.value)}
        placeholder="Ej.: se reemplazó sentadilla con barra por sentadilla goblet"
        {...erroresDe("detalle")}
      />
      {/* Abajo a la derecha: Cancelar (si hay) y después Guardar. */}
      <Stack direction="row" sx={{ justifyContent: "flex-end", flexWrap: "wrap", gap: 1 }}>
        {onCancelar && (
          <Button variant="outlined" onClick={onCancelar}>
            Cancelar
          </Button>
        )}
        <Button type="submit" variant="contained" disabled={guardando}>
          {guardando ? "Guardando…" : textoBoton}
        </Button>
      </Stack>
    </Stack>
  );
}

// Sección de anotaciones de entrenamiento dentro de la ficha del alumno.
export default function AnotacionesAlumno({ alumnoId }: { alumnoId: number }) {
  const confirmar = useConfirmar();
  const { datos: anotaciones, error, setError, recargar } = useCarga(() => anotacionesApi.listar(alumnoId), [alumnoId]);
  const [filtroTipo, setFiltroTipo] = useState<TipoAnotacion | "">("");
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [ampliadas, setAmpliadas] = useState<Set<number>>(new Set()); // con el detalle completo a la vista

  const filtradas = anotaciones?.filter((a) => !filtroTipo || a.tipo === filtroTipo) ?? [];
  const lista = useListaCorta(filtradas, 2);

  function alternarAmpliada(id: number) {
    setAmpliadas((anteriores) => {
      const nuevas = new Set(anteriores);
      if (nuevas.has(id)) nuevas.delete(id);
      else nuevas.add(id);
      return nuevas;
    });
  }

  async function crear(datos: DatosAnotacion) {
    await anotacionesApi.crear(alumnoId, datos);
    await recargar();
  }

  async function actualizar(id: number, datos: DatosAnotacion) {
    await anotacionesApi.actualizar(id, datos);
    setEditandoId(null);
    await recargar();
  }

  async function eliminar(anotacion: Anotacion) {
    const si = await confirmar({
      titulo: "¿Eliminar la anotación?",
      mensaje: `Anotación del ${formatearFecha(anotacion.fecha)}. No se puede deshacer.`,
      textoConfirmar: "Eliminar",
      peligro: true,
    });
    if (!si) return;
    try {
      await anotacionesApi.eliminar(anotacion.id);
      await recargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar");
    }
  }

  return (
    <Desplegable titulo="Anotaciones de entrenamiento">
      <FormularioAnotacion inicial={anotacionVacia()} textoBoton="Agregar anotación" onGuardar={crear} />

      <Divider sx={{ borderBottomWidth: 2, mt: 2, mb: 2 }} />

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {anotaciones === null ? (
        !error && <Cargando />
      ) : anotaciones.length === 0 ? (
        <Typography sx={{ color: "text.secondary" }}>Todavía no hay anotaciones.</Typography>
      ) : (
        <>
          <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 1, mb: 1 }}>
            <Typography sx={{ color: "text.secondary" }}>
              {filtradas.length} {filtradas.length === 1 ? "anotación" : "anotaciones"}
            </Typography>
            <TextField
              select
              value={filtroTipo}
              onChange={(e) => setFiltroTipo(e.target.value as TipoAnotacion | "")}
              slotProps={{ select: { displayEmpty: true, inputProps: { "aria-label": "Filtrar por tipo" } } }}
            >
              <MenuItem value="">Todos los tipos</MenuItem>
              {Object.entries(ETIQUETAS_TIPO_ANOTACION).map(([valor, etiqueta]) => (
                <MenuItem key={valor} value={valor}>
                  {etiqueta}
                </MenuItem>
              ))}
            </TextField>
          </Stack>

          <Box component="ul" sx={{ m: 0, p: 0, listStyle: "none" }}>
            {lista.visibles.map((anotacion) => (
              <Box component="li" key={anotacion.id} sx={{ borderTop: 2, borderColor: "divider", py: 1.5 }}>
                {editandoId === anotacion.id ? (
                  <FormularioAnotacion
                    inicial={datosDesdeAnotacion(anotacion)}
                    textoBoton="Guardar cambios"
                    onGuardar={(datos) => actualizar(anotacion.id, datos)}
                    onCancelar={() => setEditandoId(null)}
                  />
                ) : (
                  <>
                    <Stack direction="row" sx={{ alignItems: "center", flexWrap: "wrap", gap: 1 }}>
                      <Insignia>{ETIQUETAS_TIPO_ANOTACION[anotacion.tipo]}</Insignia>
                      <Typography component="span" sx={{ color: "text.secondary" }}>
                        {formatearFecha(anotacion.fecha)}
                      </Typography>
                      <Stack direction="row" sx={{ ml: "auto", gap: 0.5 }}>
                        <Button size="small" onClick={() => setEditandoId(anotacion.id)}>
                          Editar
                        </Button>
                        <Button size="small" color="error" onClick={() => eliminar(anotacion)}>
                          Eliminar
                        </Button>
                      </Stack>
                    </Stack>
                    <Typography sx={{ mt: 0.75, whiteSpace: "pre-line" }}>
                      {anotacion.detalle.length <= LARGO_RESUMEN || ampliadas.has(anotacion.id)
                        ? anotacion.detalle
                        : `${anotacion.detalle.slice(0, LARGO_RESUMEN).trimEnd()}…`}
                      {anotacion.detalle.length > LARGO_RESUMEN && (
                        <Button size="small" onClick={() => alternarAmpliada(anotacion.id)} sx={{ ml: 0.5, py: 0, minWidth: 0 }}>
                          {ampliadas.has(anotacion.id) ? "Ver menos" : "Ver más"}
                        </Button>
                      )}
                    </Typography>
                  </>
                )}
              </Box>
            ))}
          </Box>

          {filtradas.length === 0 && <Typography sx={{ color: "text.secondary" }}>No hay anotaciones de ese tipo.</Typography>}

          <BotonVerTodos lista={lista} femenino />
        </>
      )}
    </Desplegable>
  );
}
