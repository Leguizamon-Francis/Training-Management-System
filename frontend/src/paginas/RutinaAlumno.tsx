import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useParams } from "react-router";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import FormControlLabel from "@mui/material/FormControlLabel";
import LinearProgress from "@mui/material/LinearProgress";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import type { SxProps, Theme } from "@mui/material/styles";
import { ErrorApi } from "../api/cliente";
import { rutinaAlumnoApi, type ClaveSemana, type DiaModelo3, type EjercicioModelo3, type EjercicioPlanilla } from "../api/rutinaAlumno";
import Cargando from "../componentes/Cargando";
import VideoEjercicio from "../componentes/VideoEjercicio";
import { Logo } from "../componentes/Iconos";
import { useCarga } from "../hooks/useCarga";
import { formatearFecha } from "../utils/formato";

// Pantalla del alumno (sin usuario, con el link que le pasó el profesor): elige el día y la semana, ve todos los
// ejercicios de ese día y puede cambiar cualquier casillero (menos el video de cada ejercicio, que se mira en una
// ventana sin salir de la página). Lo que escribe se guarda solo, a los pocos segundos.
// En "Modelo Rutina 3" las cuentas (volumen, totales, progreso, con la última semana) las hace el servidor y vuelven
// con cada guardado.

const ESPERA_GUARDADO_MS = 1000;
const REINTENTO_MS = 5000;

const COLUMNAS: { clave: ClaveSemana; titulo: string }[] = [
  { clave: "series", titulo: "Series" },
  { clave: "reps", titulo: "Reps" },
  { clave: "rpe", titulo: "RPE" },
  { clave: "kgsSugeridos", titulo: "Kgs sug." },
  { clave: "kgs", titulo: "Kgs" },
];

type Estado = "guardado" | "pendiente" | "guardando" | "error" | "cortado";

const TEXTO_ESTADO: Record<Estado, string> = {
  guardado: "Todo guardado",
  pendiente: "Guardando…",
  guardando: "Guardando…",
  error: "Sin conexión: se guarda cuando vuelva",
  cortado: "El link ya no está activo: lo último no se guardó",
};

export default function RutinaAlumno() {
  const { centro = "", link = "" } = useParams();
  const { datos, error } = useCarga(() => rutinaAlumnoApi.obtener(centro, link), [centro, link]);
  const [valores, setValores] = useState<Record<string, string>>({});
  const [calculados, setCalculados] = useState<Record<string, string>>({});
  const [estado, setEstado] = useState<Estado>("guardado");

  const pendientes = useRef<Record<string, string>>({}); // cambios todavía sin guardar
  const enCurso = useRef(false);
  const temporizador = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!datos) return;
    setValores(datos.valores);
    setCalculados(datos.calculados);
  }, [datos]);

  const guardar = useCallback(async () => {
    window.clearTimeout(temporizador.current);
    if (enCurso.current || Object.keys(pendientes.current).length === 0) return;
    const cambios = pendientes.current;
    pendientes.current = {};
    enCurso.current = true;
    setEstado("guardando");
    try {
      setCalculados(await rutinaAlumnoApi.guardar(centro, link, cambios));
      enCurso.current = false;
      if (Object.keys(pendientes.current).length > 0) void guardar(); // lo que se escribió mientras tanto
      else setEstado("guardado");
    } catch (err) {
      enCurso.current = false;
      // El profesor cortó el link o la rutina venció: no tiene sentido reintentar.
      if (err instanceof ErrorApi && (err.estado === 404 || err.estado === 410)) {
        setEstado("cortado");
        return;
      }
      pendientes.current = { ...cambios, ...pendientes.current }; // lo más nuevo gana
      setEstado("error");
      temporizador.current = window.setTimeout(() => void guardar(), REINTENTO_MS);
    }
  }, [centro, link]);

  function cambiar(campo: string, valor: string) {
    setValores((actuales) => ({ ...actuales, [campo]: valor }));
    pendientes.current[campo] = valor;
    setEstado((actual) => (actual === "error" || actual === "cortado" ? actual : "pendiente"));
    window.clearTimeout(temporizador.current);
    temporizador.current = window.setTimeout(() => void guardar(), ESPERA_GUARDADO_MS);
  }

  // Si el alumno cierra o cambia de aplicación con cambios sin guardar, se mandan igual.
  useEffect(() => {
    function alEsconder() {
      if (document.visibilityState === "hidden") void guardar();
    }
    function antesDeCerrar(evento: BeforeUnloadEvent) {
      if (Object.keys(pendientes.current).length > 0 || enCurso.current) evento.preventDefault();
    }
    document.addEventListener("visibilitychange", alEsconder);
    window.addEventListener("beforeunload", antesDeCerrar);
    return () => {
      document.removeEventListener("visibilitychange", alEsconder);
      window.removeEventListener("beforeunload", antesDeCerrar);
    };
  }, [guardar]);

  // Ancho de lectura cómodo en el celular, y en la compu no se estira de más.
  const marco = { maxWidth: "42rem", mx: "auto", px: 2, pt: 2, pb: 6 };

  if (!datos) {
    return (
      <Box component="main" sx={marco}>
        <Encabezado />
        <Box sx={{ mt: 2 }}>{error ? <Alert severity="error">{error}</Alert> : <Cargando />}</Box>
      </Box>
    );
  }

  const v = (campo: string) => valores[campo] ?? "";
  const indicador = (
    <Typography role="status" sx={{ fontSize: "0.85rem", textAlign: "right", color: COLOR_ESTADO[estado] }}>
      {TEXTO_ESTADO[estado]}
    </Typography>
  );

  return (
    <Box component="main" sx={marco}>
      <Encabezado />
      <Typography variant="h1" sx={{ mt: 1.5, mb: 0.5 }}>
        {datos.nombre ? `Rutina de ${datos.nombre}` : "Rutina"}
      </Typography>
      <Typography sx={{ color: "text.secondary" }}>
        {datos.deporte && `${datos.deporte} · `}
        Del {formatearFecha(datos.desde)} al {formatearFecha(datos.hasta)}
      </Typography>
      {datos.modelo === "MODELO_RUTINA_3" ? (
        <VistaModelo3
          dias={datos.dias}
          bloques={datos.bloques}
          marcado={datos.marcado}
          v={v}
          calculado={(campo) => calculados[campo] ?? ""}
          cambiar={cambiar}
          indicador={indicador}
        />
      ) : (
        <VistaPlanilla6Semanas dias={datos.dias} v={v} cambiar={cambiar} indicador={indicador} />
      )}
    </Box>
  );
}

const COLOR_ESTADO: Record<Estado, string> = {
  guardado: "success.main",
  pendiente: "text.secondary",
  guardando: "text.secondary",
  error: "warning.main",
  cortado: "error.main",
};

function Encabezado() {
  return (
    <Stack component="header" direction="row" spacing={1} sx={{ alignItems: "center", fontWeight: 700 }}>
      <Logo />
      <span>DV Training</span>
    </Stack>
  );
}

// Día, semana y estado del guardado quedan a la vista al deslizar.
function Barra({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        position: "sticky",
        top: 0,
        zIndex: 5,
        mx: -2,
        my: 2,
        px: 2,
        pt: 1.5,
        pb: 1,
        bgcolor: "background.default",
        borderBottom: 2,
        borderColor: "divider",
      }}
    >
      {children}
    </Box>
  );
}

// Fila de chips que se desliza de costado si no entran todos (en el celular, los días).
function FilaChips({ ayuda, children }: { ayuda: string; children: ReactNode }) {
  return (
    <Stack direction="row" role="group" aria-label={ayuda} sx={{ gap: 1, overflowX: "auto", pb: 1 }}>
      {children}
    </Stack>
  );
}

function ChipElegible({ texto, elegido, onClick }: { texto: string; elegido: boolean; onClick: () => void }) {
  return (
    <Chip
      label={texto}
      color={elegido ? "primary" : "default"}
      variant={elegido ? "filled" : "outlined"}
      aria-pressed={elegido}
      onClick={onClick}
      sx={{
        flex: "0 0 auto",
        height: "auto",
        py: "0.45rem",
        fontSize: "1rem",
        border: 2,
        borderColor: elegido ? "primary.main" : "divider",
        bgcolor: elegido ? undefined : "background.paper",
        "& .MuiChip-label": { px: "0.85rem" },
      }}
    />
  );
}

// Chips para elegir el día: solo los que tienen algún ejercicio escrito (si no hay ninguno, todos).
interface PropsChipsDia {
  titulos: string[];
  conEjercicios: boolean[];
  dia: number | null;
  elegir: (dia: number) => void;
}

function ChipsDia({ titulos, conEjercicios, dia, elegir }: PropsChipsDia) {
  const ninguno = !conEjercicios.some(Boolean);
  return (
    <FilaChips ayuda="Día">
      {titulos.map((titulo, i) =>
        conEjercicios[i] || ninguno ? <ChipElegible key={i} texto={titulo.replace("Dia", "Día")} elegido={dia === i} onClick={() => elegir(i)} /> : null,
      )}
    </FilaChips>
  );
}

function ChipsSemana({ cantidad, semana, elegir }: { cantidad: number; semana: number | null; elegir: (semana: number) => void }) {
  return (
    <FilaChips ayuda="Semana">
      {Array.from({ length: cantidad }, (_, s) => (
        <ChipElegible key={s} texto={`Semana ${s + 1}`} elegido={semana === s} onClick={() => elegir(s)} />
      ))}
    </FilaChips>
  );
}

function BotonVacios({ cantidad, abierto, cambiar }: { cantidad: number; abierto: boolean; cambiar: () => void }) {
  if (cantidad === 0) return null;
  return (
    <Button variant="outlined" fullWidth onClick={cambiar}>
      {abierto ? "Ocultar ejercicios vacíos" : `Mostrar ejercicios vacíos (${cantidad})`}
    </Button>
  );
}

function Aviso({ children }: { children: ReactNode }) {
  return <Typography sx={{ color: "text.secondary", mb: 2 }}>{children}</Typography>;
}

// Tarjeta de un ejercicio; con "Completado" tildado, el borde en verde.
function TarjetaEjercicio({ hecho = false, children }: { hecho?: boolean; children: ReactNode }) {
  return (
    <Card sx={[{ mb: 2 }, hecho && { borderColor: "success.main" }]}>
      <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
        <Stack spacing={1.5}>{children}</Stack>
      </CardContent>
    </Card>
  );
}

// Campos de a dos o de a tres en un renglón (también en el celular: son datos cortos).
function Columnas({ cantidad, children }: { cantidad: number; children: ReactNode }) {
  return <Box sx={{ display: "grid", gridTemplateColumns: `repeat(${cantidad}, minmax(0, 1fr))`, gap: 1 }}>{children}</Box>;
}

interface PropsVista {
  v: (campo: string) => string;
  cambiar: (campo: string, valor: string) => void;
  indicador: ReactNode;
}

// ---------- "Planilla 6 semanas": día y semana ----------

function VistaPlanilla6Semanas({ dias, v, cambiar, indicador }: PropsVista & { dias: { titulo: string; ejercicios: EjercicioPlanilla[] }[] }) {
  const [dia, setDia] = useState<number | null>(null);
  const [semana, setSemana] = useState<number | null>(null);
  const [verVacios, setVerVacios] = useState(false);

  const cantidadSemanas = dias[0]?.ejercicios[0]?.semanas.length ?? 0;
  const ejercicios = dia !== null && semana !== null ? dias[dia].ejercicios : [];
  const tieneAlgo = (e: EjercicioPlanilla) =>
    [e.ejercicio, e.video, e.numero, e.notas, e.rm].some((campo) => v(campo).trim()) ||
    Object.values(e.semanas[semana ?? 0]).flat().some((campo) => v(campo).trim());
  const llenos = ejercicios.filter(tieneAlgo);
  const vacios = ejercicios.filter((e) => !tieneAlgo(e));

  return (
    <>
      <Barra>
        <ChipsDia
          titulos={dias.map((d) => d.titulo)}
          conEjercicios={dias.map((d) => d.ejercicios.some((e) => v(e.ejercicio).trim()))}
          dia={dia}
          elegir={setDia}
        />
        {dia !== null && <ChipsSemana cantidad={cantidadSemanas} semana={semana} elegir={setSemana} />}
        {indicador}
      </Barra>

      {dia === null ? (
        <Aviso>Elegí el día.</Aviso>
      ) : semana === null ? (
        <Aviso>Elegí la semana.</Aviso>
      ) : (
        <>
          {llenos.length === 0 && <Aviso>Este día todavía no tiene ejercicios en esta semana.</Aviso>}
          {(verVacios ? ejercicios : llenos).map((e) => (
            <Ejercicio key={e.ejercicio} ejercicio={e} semana={semana} v={v} cambiar={cambiar} />
          ))}
          <BotonVacios cantidad={vacios.length} abierto={verVacios} cambiar={() => setVerVacios(!verVacios)} />
        </>
      )}
    </>
  );
}

interface PropsEjercicio {
  ejercicio: EjercicioPlanilla;
  semana: number;
  v: (campo: string) => string;
  cambiar: (campo: string, valor: string) => void;
}

function Ejercicio({ ejercicio: e, semana, v, cambiar }: PropsEjercicio) {
  const campos = e.semanas[semana];
  const texto = (campo: string, etiqueta: string, varias = false) => (
    <TextoQueCrece etiqueta={etiqueta} valor={v(campo)} cambiar={(valor) => cambiar(campo, valor)} unRenglon={!varias} />
  );

  return (
    <TarjetaEjercicio>
      <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start" }}>
        <TextoQueCrece
          valor={v(e.numero)}
          cambiar={(valor) => cambiar(e.numero, valor)}
          ayuda="Número"
          placeholder="N°"
          unRenglon
          sx={{ ...ESTILO_COMPACTO, flex: "0 0 3.25rem" }}
        />
        <TextoQueCrece
          valor={v(e.ejercicio)}
          cambiar={(valor) => cambiar(e.ejercicio, valor)}
          ayuda="Ejercicio"
          placeholder="Ejercicio"
          unRenglon
          sx={ESTILO_TITULO}
        />
      </Stack>
      <VideoEjercicio link={v(e.video)} ejercicio={v(e.ejercicio)} />

      {texto(e.notas, "Notas", true)}
      <Columnas cantidad={2}>
        {texto(e.descanso, "Descanso")}
        {texto(e.rm, "RM anteriores")}
      </Columnas>

      {/* Dos renglones por ejercicio, como en la planilla: una columna por dato. */}
      <Box component="table" sx={{ width: "100%", tableLayout: "fixed", borderCollapse: "separate", borderSpacing: "0.3rem", mx: "-0.3rem !important" }}>
        <thead>
          <tr>
            {COLUMNAS.map((c) => (
              <Box component="th" key={c.clave} scope="col" sx={{ fontSize: "0.8rem", color: "text.secondary", textAlign: "center", fontWeight: 700 }}>
                {c.titulo}
              </Box>
            ))}
          </tr>
        </thead>
        <tbody>
          {[0, 1].map((renglon) => (
            <tr key={renglon}>
              {COLUMNAS.map((c) => {
                const campo = campos[c.clave][renglon];
                return (
                  <Box component="td" key={c.clave} sx={{ verticalAlign: "top" }}>
                    <TextoQueCrece
                      valor={v(campo)}
                      cambiar={(valor) => cambiar(campo, valor)}
                      ayuda={`${c.titulo}, renglón ${renglon + 1}`}
                      unRenglon
                      sx={ESTILO_COMPACTO}
                    />
                  </Box>
                );
              })}
            </tr>
          ))}
        </tbody>
      </Box>

      {texto(campos.anotaciones[0], "Anotaciones", true)}
      {texto(campos.correcciones[0], "Correcciones", true)}
    </TarjetaEjercicio>
  );
}

// ---------- "Modelo Rutina 3": cinco días de 4 semanas, con totales y progreso ----------

interface PropsModelo3 extends PropsVista {
  dias: DiaModelo3[];
  bloques: string[];
  marcado: string; // valor guardado de "Completado" tildado
  calculado: (campo: string) => string;
}

function VistaModelo3({ dias, bloques, marcado, v, calculado, cambiar, indicador }: PropsModelo3) {
  const [dia, setDia] = useState<number | null>(null);
  const [semana, setSemana] = useState<number | null>(null);
  const [verVacios, setVerVacios] = useState(false);

  const cantidadSemanas = dias[0]?.ejercicios[0]?.semanas.length ?? 0;
  // El bloque no cuenta: todas las filas traen uno de entrada.
  const tieneAlgo = (e: EjercicioModelo3) =>
    [e.ejercicio, e.video, e.descanso, e.info, e.completado, e.intensidad, ...Object.values(e.semanas[semana ?? 0])].some((campo) => v(campo).trim());
  const actual = dia !== null ? dias[dia] : null;
  const ejercicios = actual?.ejercicios ?? [];
  const llenos = ejercicios.filter(tieneAlgo);
  const vacios = ejercicios.filter((e) => !tieneAlgo(e));

  return (
    <>
      <Barra>
        <ChipsDia
          titulos={dias.map((d) => d.titulo)}
          conEjercicios={dias.map((d) => d.ejercicios.some((e) => v(e.ejercicio).trim()))}
          dia={dia}
          elegir={setDia}
        />
        {actual && <ChipsSemana cantidad={cantidadSemanas} semana={semana} elegir={setSemana} />}
        {indicador}
      </Barra>

      {!actual ? (
        <Aviso>Elegí el día.</Aviso>
      ) : semana === null ? (
        <Aviso>Elegí la semana.</Aviso>
      ) : (
        <>
          <TotalesDia dia={actual} ultimaSemana={cantidadSemanas} calculado={calculado} />
          {llenos.length === 0 && <Aviso>Este día todavía no tiene ejercicios en esta semana.</Aviso>}
          {(verVacios ? ejercicios : llenos).map((e) => (
            <EjercicioDia
              key={e.ejercicio}
              ejercicio={e}
              semana={semana}
              ultimaSemana={cantidadSemanas}
              bloques={bloques}
              marcado={marcado}
              v={v}
              calculado={calculado}
              cambiar={cambiar}
            />
          ))}
          <BotonVacios cantidad={vacios.length} abierto={verVacios} cambiar={() => setVerVacios(!verVacios)} />
        </>
      )}
    </>
  );
}

// Series y volumen salen de la última semana, como en la planilla.
function TotalesDia({ dia, ultimaSemana, calculado }: { dia: DiaModelo3; ultimaSemana: number; calculado: (campo: string) => string }) {
  const progreso = Math.min(100, Number.parseInt(calculado(dia.totales.progreso), 10) || 0);
  const totales = [
    { titulo: "Ejercicios", valor: calculado(dia.totales.ejercicios) },
    { titulo: `Series (sem. ${ultimaSemana})`, valor: calculado(dia.totales.series) },
    { titulo: `Volumen sem. ${ultimaSemana} (kg)`, valor: calculado(dia.totales.volumen) },
  ];
  const total = (titulo: string, valor: string, extra?: ReactNode) => (
    <Card key={titulo}>
      <CardContent sx={{ py: "0.6rem", px: "0.75rem", "&:last-child": { pb: "0.6rem" } }}>
        <Typography sx={{ fontSize: "0.85rem", color: "text.secondary" }}>{titulo}</Typography>
        {/* Números muy largos bajan de renglón en vez de salirse. */}
        <Typography component="strong" sx={{ display: "block", fontSize: "clamp(1.05rem, 5vw, 1.3rem)", fontWeight: 700, overflowWrap: "anywhere" }}>
          {valor}
        </Typography>
        {extra}
      </CardContent>
    </Card>
  );
  return (
    <Box component="section" aria-label="Totales del día" sx={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 1, mb: 2 }}>
      {totales.map((t) => total(t.titulo, t.valor || "0"))}
      {total(
        "Progreso",
        `${progreso} %`,
        <LinearProgress
          variant="determinate"
          value={progreso}
          aria-label="Progreso del día"
          sx={{ mt: 0.5, height: "0.5rem", borderRadius: 999, bgcolor: "divider", "@media (prefers-reduced-motion: reduce)": { "& .MuiLinearProgress-bar": { transition: "none" } } }}
        />,
      )}
    </Box>
  );
}

interface PropsEjercicioDia {
  ejercicio: EjercicioModelo3;
  semana: number;
  ultimaSemana: number;
  bloques: string[];
  marcado: string;
  v: (campo: string) => string;
  calculado: (campo: string) => string;
  cambiar: (campo: string, valor: string) => void;
}

function EjercicioDia({ ejercicio: e, semana, ultimaSemana, bloques, marcado, v, calculado, cambiar }: PropsEjercicioDia) {
  const campos = e.semanas[semana];
  const texto = (campo: string, etiqueta: string, varias = false) => (
    <TextoQueCrece etiqueta={etiqueta} valor={v(campo)} cambiar={(valor) => cambiar(campo, valor)} unRenglon={!varias} />
  );
  const hecho = v(e.completado) === marcado;
  const bloque = v(e.bloque);

  return (
    <TarjetaEjercicio hecho={hecho}>
      <TextoQueCrece
        valor={v(e.ejercicio)}
        cambiar={(valor) => cambiar(e.ejercicio, valor)}
        ayuda="Ejercicio"
        placeholder="Ejercicio"
        unRenglon
        sx={ESTILO_TITULO}
      />
      <VideoEjercicio link={v(e.video)} ejercicio={v(e.ejercicio)} />
      <FormControlLabel
        control={<Checkbox checked={hecho} onChange={(ev) => cambiar(e.completado, ev.target.checked ? marcado : "")} />}
        label="Completado"
        sx={{ "& .MuiFormControlLabel-label": { fontWeight: 700 }, "& .MuiSvgIcon-root": { fontSize: "1.75rem" } }}
      />

      <TextField
        select
        label="Bloque"
        value={bloques.includes(bloque) ? bloque : ""}
        onChange={(ev) => cambiar(e.bloque, ev.target.value)}
        slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
      >
        {!bloques.includes(bloque) && (
          <MenuItem value="">
            <Box component="span" sx={{ color: "text.secondary" }}>
              Elegí el bloque
            </Box>
          </MenuItem>
        )}
        {bloques.map((b) => (
          <MenuItem key={b} value={b}>
            {b}
          </MenuItem>
        ))}
      </TextField>
      <Columnas cantidad={3}>
        {texto(campos.series, "Series")}
        {texto(campos.repeticiones, "Reps")}
        {texto(campos.peso, "Peso (kg)")}
      </Columnas>
      <Typography sx={{ color: "text.secondary", overflowWrap: "anywhere" }}>
        Volumen (semana {ultimaSemana}):{" "}
        <Box component="output" sx={{ color: "text.primary", fontWeight: 700 }}>
          {calculado(e.volumen) ? `${calculado(e.volumen)} kg` : "-"}
        </Box>
      </Typography>
      <Columnas cantidad={2}>
        {texto(e.descanso, "Descanso", true)}
        {texto(e.intensidad, "Intensidad", true)}
      </Columnas>
      {texto(e.info, "Info del ejercicio", true)}
    </TarjetaEjercicio>
  );
}

// Nombre del ejercicio: más grande, como título de la tarjeta.
const ESTILO_TITULO = { flex: 1, "& textarea": { fontSize: "1.1rem", fontWeight: 700, color: "text.primary" } };

// Casilleros chicos (número y series de la planilla): poco margen adentro y el texto centrado.
const ESTILO_COMPACTO = { "& .MuiInputBase-root": { px: "0.2rem", py: "0.5rem" }, "& textarea": { textAlign: "center" } };

// Cuadro de texto que crece con lo escrito: en el celular se lee todo sin deslizar adentro del cuadro (MUI ajusta el
// alto al escribir y cuando cambia el ancho, por ejemplo al girar el teléfono).
// Con `unRenglon` (campos de una línea en la planilla) el texto solo se acomoda en varios renglones para que se vea
// entero: Enter no agrega saltos de línea y los que lleguen al pegar se cambian por espacios.
// etiqueta: título visible del campo; ayuda: solo para lectores de pantalla (campos sin título, ej.: la tabla).
interface PropsTextoQueCrece {
  valor: string;
  cambiar: (valor: string) => void;
  etiqueta?: string;
  ayuda?: string;
  placeholder?: string;
  unRenglon?: boolean;
  sx?: SxProps<Theme>;
}

function TextoQueCrece({ valor, cambiar, etiqueta, ayuda, placeholder, unRenglon = false, sx = [] }: PropsTextoQueCrece) {
  return (
    <TextField
      multiline
      minRows={1}
      fullWidth
      label={etiqueta}
      value={valor}
      placeholder={placeholder}
      onChange={(ev) => cambiar(unRenglon ? ev.target.value.replace(/\r?\n/g, " ") : ev.target.value)}
      onKeyDown={unRenglon ? (ev) => ev.key === "Enter" && ev.preventDefault() : undefined}
      slotProps={{ htmlInput: { "aria-label": etiqueta ? undefined : ayuda, enterKeyHint: unRenglon ? "next" : undefined } }}
      sx={[
        {
          minWidth: 0,
          // 16px como mínimo: si no, el iPhone agranda la pantalla al tocar el campo.
          "& textarea": { fontSize: "max(1rem, 16px)", overflowWrap: "anywhere" },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    />
  );
}
