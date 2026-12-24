import { useEffect, useState, type FormEvent } from "react";
import { Link as RouterLink, useNavigate, useParams } from "react-router";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ListSubheader from "@mui/material/ListSubheader";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { alumnosApi } from "../api/alumnos";
import { ErrorApi } from "../api/cliente";
import { evaluacionesApi, type DatosEvaluacion, type DatosResultado, type Evaluacion, type OrigenResultado } from "../api/evaluaciones";
import { pruebasApi, type CategoriaPrueba, type Prueba } from "../api/pruebas";
import AccionesFormulario from "../componentes/AccionesFormulario";
import CampoFecha from "../componentes/CampoFecha";
import Cargando from "../componentes/Cargando";
import Tarjeta from "../componentes/Tarjeta";
import Volver from "../componentes/Volver";
import { useCarga } from "../hooks/useCarga";
import { ETIQUETAS_CATEGORIA, ETIQUETAS_ORIGEN } from "../utils/evaluaciones";
import { mostrarErrores } from "../utils/errores";
import { hoyComoTexto } from "../utils/formato";
import { nombreCompleto } from "../utils/alumnos";


// Una fila del formulario = una prueba. En las que se miden por lado, la fila tiene un valor para cada lado
// y al guardar se convierte en dos resultados (izquierdo y derecho). "valor" es el de las demás pruebas; en
// una por lado solo lo tendría un resultado viejo cargado sin lado, que no se muestra pero se conserva.
// "clave" identifica la fila para React: no sirve la posición porque las filas se agregan y se quitan.
interface FilaResultado {
  clave: number;
  pruebaId: string;
  valor: string;
  valorIzq: string;
  valorDer: string;
  unidad: string;
  origen: OrigenResultado;
  observacion: string;
}

type CampoValor = "valor" | "valorIzq" | "valorDer";

let ultimaClave = 0;

function filaVacia(): FilaResultado {
  ultimaClave += 1;
  return { clave: ultimaClave, pruebaId: "", valor: "", valorIzq: "", valorDer: "", unidad: "", origen: "MANUAL", observacion: "" };
}

// Resultados guardados → filas: los dos lados de una misma prueba van juntos en una fila.
function filasDesdeEvaluacion(evaluacion: Evaluacion, pruebas: Prueba[]): FilaResultado[] {
  const filas: FilaResultado[] = [];
  for (const resultado of evaluacion.resultados) {
    const porLado = pruebas.find((p) => p.id === resultado.pruebaId)?.porLado ?? false;
    let fila = porLado ? filas.find((f) => f.pruebaId === String(resultado.pruebaId)) : undefined;
    if (!fila) {
      fila = { ...filaVacia(), pruebaId: String(resultado.pruebaId), unidad: resultado.unidad, origen: resultado.origen };
      filas.push(fila);
    }
    const campo: CampoValor = resultado.lado === "IZQ" ? "valorIzq" : resultado.lado === "DER" ? "valorDer" : "valor";
    fila[campo] = resultado.valor.replace(".", ",");
    if (resultado.observacion && !fila.observacion.includes(resultado.observacion)) {
      fila.observacion = fila.observacion ? `${fila.observacion} / ${resultado.observacion}` : resultado.observacion;
    }
  }
  return filas;
}

// Filas → resultados para la API. "origenes" dice de qué fila y campo salió cada resultado, para mostrar
// los errores del backend (que vienen por posición del resultado) en su lugar.
function resultadosDesdeFilas(filas: FilaResultado[], pruebas: Prueba[]) {
  const resultados: DatosResultado[] = [];
  const origenes: { fila: number; campoValor: CampoValor }[] = [];
  filas.forEach((fila, indice) => {
    const comun = {
      pruebaId: fila.pruebaId ? Number(fila.pruebaId) : null,
      unidad: fila.unidad,
      origen: fila.origen,
      observacion: fila.observacion,
    };
    const porLado = pruebas.find((p) => String(p.id) === fila.pruebaId)?.porLado;
    const lados: [CampoValor, DatosResultado["lado"]][] = porLado
      ? [["valorIzq", "IZQ"], ["valorDer", "DER"], ["valor", null]]
      : [["valor", null]];
    for (const [campoValor, lado] of lados) {
      if (porLado && !fila[campoValor].trim()) continue; // por lado: solo los lados que se cargaron
      resultados.push({ ...comun, valor: fila[campoValor], lado });
      origenes.push({ fila: indice, campoValor });
    }
  });
  return { resultados, origenes };
}

// Se usa para cargar (/evaluaciones/alumnos/:id/nueva) y para editar (/evaluaciones/:evaluacionId/editar).
export default function EvaluacionFormulario() {
  const parametros = useParams();
  const evaluacionId = parametros.evaluacionId ? Number(parametros.evaluacionId) : null;
  const navigate = useNavigate();

  const [alumnoId, setAlumnoId] = useState(parametros.id ? Number(parametros.id) : null);
  const [pruebas, setPruebas] = useState<Prueba[]>([]);
  const [fecha, setFecha] = useState(hoyComoTexto());
  const [observaciones, setObservaciones] = useState("");
  const [numero, setNumero] = useState<number | null>(null); // "Evaluación n°" (solo al editar)
  const [filas, setFilas] = useState<FilaResultado[]>([filaVacia()]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [errores, setErrores] = useState<Record<string, string[]>>({});

  useEffect(() => {
    // Se traen todas las pruebas (también las desactivadas y eliminadas) para poder mostrar las de evaluaciones viejas.
    Promise.all([pruebasApi.listar(true, true), evaluacionId ? evaluacionesApi.obtener(evaluacionId) : null])
      .then(([listaPruebas, evaluacion]) => {
        setPruebas(listaPruebas);
        if (evaluacion) {
          setAlumnoId(evaluacion.alumnoId);
          setFecha(evaluacion.fecha.slice(0, 10));
          setObservaciones(evaluacion.observaciones ?? "");
          setNumero(evaluacion.idEvaluacion);
          setFilas(filasDesdeEvaluacion(evaluacion, listaPruebas));
        }
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setCargando(false));
  }, [evaluacionId]);

  const { datos: alumno } = useCarga(() => (alumnoId ? alumnosApi.obtener(alumnoId) : Promise.resolve(null)), [alumnoId]);

  // Al editar se vuelve al detalle de la evaluación; al crear, a las evaluaciones del alumno.
  const volverA = evaluacionId
    ? `/evaluaciones/${evaluacionId}`
    : alumnoId
      ? `/evaluaciones/alumnos/${alumnoId}`
      : "/alumnos";

  const pruebaDe = (fila: FilaResultado) => pruebas.find((p) => String(p.id) === fila.pruebaId);

  function cambiarFila(clave: number, campo: keyof FilaResultado, valor: string) {
    setFilas((anteriores) =>
      anteriores.map((fila) => {
        if (fila.clave !== clave) return fila;
        const nueva = { ...fila, [campo]: valor };
        // Al elegir la prueba se completa su unidad (la del catálogo: no se escribe a mano, para que todos
        // los resultados de una prueba queden en la misma unidad) y se vacían los valores que esa prueba
        // no usa: los de cada lado, o el único.
        if (campo === "pruebaId") {
          const prueba = pruebas.find((p) => String(p.id) === valor);
          nueva.unidad = prueba?.unidad ?? "";
          if (prueba?.porLado) nueva.valor = "";
          else nueva.valorIzq = nueva.valorDer = "";
        }
        return nueva;
      }),
    );
  }

  function quitarFila(clave: number) {
    setFilas((anteriores) => anteriores.filter((fila) => fila.clave !== clave));
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!alumnoId) return;
    setError("");
    setErrores({});

    // En una prueba por lado hace falta al menos un lado (puede faltar uno, ej.: por una lesión).
    const sinLados = filas.findIndex((fila) => pruebaDe(fila)?.porLado && !fila.valorIzq.trim() && !fila.valorDer.trim() && !fila.valor.trim());
    if (sinLados >= 0) {
      setErrores({ [`filas.${sinLados}.valorIzq`]: ["Cargá el izquierdo, el derecho o los dos"] });
      return;
    }

    const { resultados, origenes } = resultadosDesdeFilas(filas, pruebas);
    const datos: DatosEvaluacion = { fecha, observaciones, resultados };

    setGuardando(true);
    try {
      if (evaluacionId) {
        await evaluacionesApi.actualizar(evaluacionId, datos);
      } else {
        await evaluacionesApi.crear(alumnoId, datos);
      }
      navigate(volverA);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar");
      if (err instanceof ErrorApi) {
        // "resultados.3.valor" → el campo de la fila de la que salió el resultado 3.
        const porFila: Record<string, string[]> = {};
        for (const [clave, mensajes] of Object.entries(err.campos)) {
          const partes = clave.match(/^resultados\.(\d+)\.(\w+)$/);
          const origen = partes && origenes[Number(partes[1])];
          const destino = origen ? `filas.${origen.fila}.${partes[2] === "valor" ? origen.campoValor : partes[2]}` : clave;
          porFila[destino] = [...(porFila[destino] ?? []), ...mensajes];
        }
        setErrores(porFila);
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setGuardando(false);
    }
  }

  if (cargando) {
    return <Cargando />;
  }

  const categorias = Object.keys(ETIQUETAS_CATEGORIA) as CategoriaPrueba[];

  // Opciones de "Test", agrupadas por categoría. El menú de MUI necesita una lista plana (sin <optgroup>): cada
  // categoría es un título (ListSubheader) seguido de sus tests.
  function opcionesDeTest(fila: FilaResultado) {
    return categorias.flatMap((categoria) => {
      // Las inactivas solo aparecen si ya estaban elegidas en esta fila.
      const opciones = pruebas.filter((p) => p.categoria === categoria && (p.activa || String(p.id) === fila.pruebaId));
      if (opciones.length === 0) return [];
      return [
        <ListSubheader key={categoria}>{ETIQUETAS_CATEGORIA[categoria]}</ListSubheader>,
        ...opciones.map((prueba) => (
          <MenuItem key={prueba.id} value={String(prueba.id)}>
            {prueba.nombre}
          </MenuItem>
        )),
      ];
    });
  }

  return (
    <section>
      <Volver a={volverA}>
        {evaluacionId ? `Evaluación n° ${numero ?? ""}` : alumno ? `${nombreCompleto(alumno)}` : "Evaluaciones"}
      </Volver>
      <Typography variant="h1" sx={{ mb: 2 }}>
        {evaluacionId ? `Editar evaluación n° ${numero ?? ""}` : "Nueva evaluación"}
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <form onSubmit={enviar} noValidate>
        {/* Fecha (angosta, del ancho de la fecha) y Observaciones en la misma fila; en el celular, una debajo de la otra. */}
        <Tarjeta>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "minmax(11rem, 14rem) 1fr" }, gap: 2 }}>
            <CampoFecha
              etiqueta="Fecha"
              obligatorio
              valor={fecha}
              onCambio={setFecha}
              max={hoyComoTexto()}
              error={Boolean(errores.fecha?.length)}
              ayuda={errores.fecha?.join(" ")}
            />
            <TextField
              label="Observaciones"
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              {...mostrarErrores(errores.observaciones)}
            />
          </Box>
        </Tarjeta>

        <Tarjeta titulo="Registros">
          {errores.resultados && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {errores.resultados.join(". ")}
            </Alert>
          )}

          {filas.map((fila, indice) => {
            const erroresDe = (campo: string) => mostrarErrores(errores[`filas.${indice}.${campo}`]);
            const porLado = pruebaDe(fila)?.porLado ?? false;
            // Sin lados, "Valor" ocupa el lugar de Izquierdo y Derecho (así no queda un hueco al final de la fila).
            const campoValor = (campo: CampoValor, etiqueta: string, obligatorio: boolean) => (
              <TextField
                sx={campo === "valor" ? { "@media (min-width: 1000px)": { gridColumn: "span 2" } } : undefined}
                label={etiqueta}
                required={obligatorio}
                value={fila[campo]}
                onChange={(e) => cambiarFila(fila.clave, campo, e.target.value)}
                placeholder="Ej.: 32,5"
                slotProps={{ htmlInput: { inputMode: "decimal" } }}
                {...erroresDe(campo)}
              />
            );
            return (
              <Box key={fila.clave} sx={{ border: 2, borderColor: "divider", borderRadius: "var(--radio)", p: 1.5, mb: 1.5 }}>
                {/* Una fila en la computadora; dos columnas en pantallas medianas; una en el celular. */}
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" },
                    "@media (min-width: 1000px)": { gridTemplateColumns: "2fr 1fr 1fr 0.8fr 1.4fr" },
                    gap: 2,
                    mb: 2,
                  }}
                >
                  <TextField
                    select
                    label="Test"
                    required
                    value={fila.pruebaId}
                    onChange={(e) => cambiarFila(fila.clave, "pruebaId", e.target.value)}
                    slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
                    sx={{ gridColumn: { sm: "1 / -1" }, "@media (min-width: 1000px)": { gridColumn: "auto" } }}
                    {...erroresDe("pruebaId")}
                  >
                    <MenuItem value="">
                      <Box component="span" sx={{ color: "text.secondary" }}>
                        Elegí un test…
                      </Box>
                    </MenuItem>
                    {opcionesDeTest(fila)}
                  </TextField>
                  {porLado ? (
                    <>
                      {campoValor("valorIzq", "Izquierdo", false)}
                      {campoValor("valorDer", "Derecho", false)}
                    </>
                  ) : (
                    campoValor("valor", "Valor", true)
                  )}
                  <TextField
                    label="Unidad"
                    value={fila.unidad || "—"}
                    slotProps={{ htmlInput: { readOnly: true, tabIndex: -1 }, inputLabel: { shrink: true } }}
                    {...erroresDe("unidad")}
                  />
                  <TextField
                    select
                    label="Origen"
                    value={fila.origen}
                    onChange={(e) => cambiarFila(fila.clave, "origen", e.target.value)}
                    {...erroresDe("origen")}
                  >
                    {Object.entries(ETIQUETAS_ORIGEN).map(([valor, etiqueta]) => (
                      <MenuItem key={valor} value={valor}>
                        {etiqueta}
                      </MenuItem>
                    ))}
                  </TextField>
                </Box>
                <Stack direction="row" sx={{ alignItems: "flex-start", gap: 1 }}>
                  <TextField
                    label="Observación"
                    value={fila.observacion}
                    onChange={(e) => cambiarFila(fila.clave, "observacion", e.target.value)}
                    sx={{ flex: 1 }}
                    {...erroresDe("observacion")}
                  />
                  {filas.length > 1 && (
                    <Button color="error" onClick={() => quitarFila(fila.clave)} sx={{ mt: 0.25 }}>
                      Quitar
                    </Button>
                  )}
                </Stack>
              </Box>
            );
          })}

          <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
            <Button variant="outlined" onClick={() => setFilas([...filas, filaVacia()])}>
              + Agregar test
            </Button>
          </Stack>
        </Tarjeta>

        <AccionesFormulario>
          <Button variant="outlined" component={RouterLink} to={volverA}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" disabled={guardando}>
            {guardando ? "Guardando…" : evaluacionId ? "Guardar cambios" : "Guardar evaluación"}
          </Button>
        </AccionesFormulario>
      </form>
    </section>
  );
}
