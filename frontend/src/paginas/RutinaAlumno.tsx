import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useParams } from "react-router";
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

  if (!datos) {
    return (
      <main className="rutina-alumno">
        <Encabezado />
        {error ? <p className="mensaje-error">{error}</p> : <Cargando />}
      </main>
    );
  }

  const v = (campo: string) => valores[campo] ?? "";
  const indicador = (
    <p className={`indicador-guardado estado-${estado}`} role="status">
      {TEXTO_ESTADO[estado]}
    </p>
  );

  return (
    <main className="rutina-alumno">
      <Encabezado />
      <h1>{datos.nombre ? `Rutina de ${datos.nombre}` : "Rutina"}</h1>
      <p className="texto-suave">
        {datos.deporte && `${datos.deporte} · `}
        Del {formatearFecha(datos.desde)} al {formatearFecha(datos.hasta)}
      </p>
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
    </main>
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
    <div className="selector-chips" role="group" aria-label="Día">
      {titulos.map((titulo, i) =>
        conEjercicios[i] || ninguno ? (
          <button key={i} type="button" className={dia === i ? "chip chip-activo" : "chip"} aria-pressed={dia === i} onClick={() => elegir(i)}>
            {titulo.replace("Dia", "Día")}
          </button>
        ) : null,
      )}
    </div>
  );
}

function ChipsSemana({ cantidad, semana, elegir }: { cantidad: number; semana: number | null; elegir: (semana: number) => void }) {
  return (
    <div className="selector-chips" role="group" aria-label="Semana">
      {Array.from({ length: cantidad }, (_, s) => (
        <button key={s} type="button" className={semana === s ? "chip chip-activo" : "chip"} aria-pressed={semana === s} onClick={() => elegir(s)}>
          Semana {s + 1}
        </button>
      ))}
    </div>
  );
}

function BotonVacios({ cantidad, abierto, cambiar }: { cantidad: number; abierto: boolean; cambiar: () => void }) {
  if (cantidad === 0) return null;
  return (
    <button type="button" className="boton-secundario boton-ancho" onClick={cambiar}>
      {abierto ? "Ocultar ejercicios vacíos" : `Mostrar ejercicios vacíos (${cantidad})`}
    </button>
  );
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
      <div className="rutina-alumno-barra">
        <ChipsDia
          titulos={dias.map((d) => d.titulo)}
          conEjercicios={dias.map((d) => d.ejercicios.some((e) => v(e.ejercicio).trim()))}
          dia={dia}
          elegir={setDia}
        />
        {dia !== null && <ChipsSemana cantidad={cantidadSemanas} semana={semana} elegir={setSemana} />}
        {indicador}
      </div>

      {dia === null ? (
        <p className="texto-suave">Elegí el día.</p>
      ) : semana === null ? (
        <p className="texto-suave">Elegí la semana.</p>
      ) : (
        <>
          {llenos.length === 0 && <p className="texto-suave">Este día todavía no tiene ejercicios en esta semana.</p>}
          {(verVacios ? ejercicios : llenos).map((e) => (
            <Ejercicio key={e.ejercicio} ejercicio={e} semana={semana} v={v} cambiar={cambiar} />
          ))}
          <BotonVacios cantidad={vacios.length} abierto={verVacios} cambiar={() => setVerVacios(!verVacios)} />
        </>
      )}
    </>
  );
}

function Encabezado() {
  return (
    <header className="rutina-alumno-marca">
      <Logo />
      <span>DV Training</span>
    </header>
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
    <label className="campo">
      {etiqueta}
      {varias ? (
        <TextoQueCrece valor={v(campo)} cambiar={(valor) => cambiar(campo, valor)} />
      ) : (
        <TextoQueCrece valor={v(campo)} cambiar={(valor) => cambiar(campo, valor)} unRenglon />
      )}
    </label>
  );

  return (
    <article className="tarjeta ejercicio-alumno">
      <div className="ejercicio-alumno-titulo">
        <TextoQueCrece
          className="ejercicio-alumno-numero"
          valor={v(e.numero)}
          cambiar={(valor) => cambiar(e.numero, valor)}
          etiqueta="Número"
          placeholder="N°"
          unRenglon
        />
        <TextoQueCrece valor={v(e.ejercicio)} cambiar={(valor) => cambiar(e.ejercicio, valor)} etiqueta="Ejercicio" placeholder="Ejercicio" unRenglon />
      </div>
      <VideoEjercicio link={v(e.video)} ejercicio={v(e.ejercicio)} />

      {texto(e.notas, "Notas", true)}
      <div className="ejercicio-alumno-dos">
        {texto(e.descanso, "Descanso")}
        {texto(e.rm, "RM anteriores")}
      </div>

      <table className="series-alumno">
        <thead>
          <tr>
            {COLUMNAS.map((c) => (
              <th key={c.clave} scope="col">
                {c.titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[0, 1].map((renglon) => (
            <tr key={renglon}>
              {COLUMNAS.map((c) => {
                const campo = campos[c.clave][renglon];
                return (
                  <td key={c.clave}>
                    <TextoQueCrece
                      valor={v(campo)}
                      cambiar={(valor) => cambiar(campo, valor)}
                      etiqueta={`${c.titulo}, renglón ${renglon + 1}`}
                      unRenglon
                    />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      {texto(campos.anotaciones[0], "Anotaciones", true)}
      {texto(campos.correcciones[0], "Correcciones", true)}
    </article>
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
      <div className="rutina-alumno-barra">
        <ChipsDia
          titulos={dias.map((d) => d.titulo)}
          conEjercicios={dias.map((d) => d.ejercicios.some((e) => v(e.ejercicio).trim()))}
          dia={dia}
          elegir={setDia}
        />
        {actual && <ChipsSemana cantidad={cantidadSemanas} semana={semana} elegir={setSemana} />}
        {indicador}
      </div>

      {!actual ? (
        <p className="texto-suave">Elegí el día.</p>
      ) : semana === null ? (
        <p className="texto-suave">Elegí la semana.</p>
      ) : (
        <>
          <TotalesDia dia={actual} ultimaSemana={cantidadSemanas} calculado={calculado} />
          {llenos.length === 0 && <p className="texto-suave">Este día todavía no tiene ejercicios en esta semana.</p>}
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
  return (
    <section className="totales-alumno" aria-label="Totales del día">
      {totales.map((total) => (
        <div key={total.titulo} className="tarjeta total-alumno">
          <span>{total.titulo}</span>
          <strong>{total.valor || "0"}</strong>
        </div>
      ))}
      <div className="tarjeta total-alumno">
        <span>Progreso</span>
        <strong>{progreso} %</strong>
        <div className="barra-progreso-alumno" role="progressbar" aria-valuenow={progreso} aria-valuemin={0} aria-valuemax={100} aria-label="Progreso del día">
          <div style={{ width: `${progreso}%` }} />
        </div>
      </div>
    </section>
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
    <label className="campo">
      {etiqueta}
      {varias ? (
        <TextoQueCrece valor={v(campo)} cambiar={(valor) => cambiar(campo, valor)} />
      ) : (
        <TextoQueCrece valor={v(campo)} cambiar={(valor) => cambiar(campo, valor)} unRenglon />
      )}
    </label>
  );
  const hecho = v(e.completado) === marcado;

  return (
    <article className={hecho ? "tarjeta ejercicio-alumno ejercicio-hecho" : "tarjeta ejercicio-alumno"}>
      <div className="ejercicio-alumno-titulo">
        <TextoQueCrece valor={v(e.ejercicio)} cambiar={(valor) => cambiar(e.ejercicio, valor)} etiqueta="Ejercicio" placeholder="Ejercicio" unRenglon />
      </div>
      <VideoEjercicio link={v(e.video)} ejercicio={v(e.ejercicio)} />
      <label className="completado-alumno">
        <input type="checkbox" checked={hecho} onChange={(ev) => cambiar(e.completado, ev.target.checked ? marcado : "")} />
        Completado
      </label>

      <label className="campo">
        Bloque
        <select value={v(e.bloque)} onChange={(ev) => cambiar(e.bloque, ev.target.value)}>
          {!bloques.includes(v(e.bloque)) && <option value="">Elegí el bloque</option>}
          {bloques.map((bloque) => (
            <option key={bloque}>{bloque}</option>
          ))}
        </select>
      </label>
      <div className="ejercicio-alumno-tres">
        {texto(campos.series, "Series")}
        {texto(campos.repeticiones, "Reps")}
        {texto(campos.peso, "Peso (kg)")}
      </div>
      <p className="volumen-alumno">
        Volumen (semana {ultimaSemana}): <output>{calculado(e.volumen) ? `${calculado(e.volumen)} kg` : "-"}</output>
      </p>
      <div className="ejercicio-alumno-dos">
        {texto(e.descanso, "Descanso", true)}
        {texto(e.intensidad, "Intensidad", true)}
      </div>
      {texto(e.info, "Info del ejercicio", true)}
    </article>
  );
}

// Cuadro de texto que crece con lo escrito: en el celular se lee todo sin deslizar adentro del cuadro.
// Con `unRenglon` (campos de una línea en la planilla) el texto solo se acomoda en varios renglones para que se vea
// entero: Enter no agrega saltos de línea y los que lleguen al pegar se cambian por espacios.
interface PropsTextoQueCrece {
  valor: string;
  cambiar: (valor: string) => void;
  etiqueta?: string;
  placeholder?: string;
  className?: string;
  unRenglon?: boolean;
}

function TextoQueCrece({ valor, cambiar, etiqueta, placeholder, className, unRenglon = false }: PropsTextoQueCrece) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const cuadro = ref.current;
    if (!cuadro) return;
    const ajustar = () => {
      cuadro.style.height = "auto";
      cuadro.style.height = `${cuadro.scrollHeight + cuadro.offsetHeight - cuadro.clientHeight}px`;
    };
    ajustar();
    // Al girar el teléfono cambia el ancho y con él los renglones (los cambios de alto no importan).
    let ancho = cuadro.clientWidth;
    const observador = new ResizeObserver(() => {
      if (cuadro.clientWidth === ancho) return;
      ancho = cuadro.clientWidth;
      ajustar();
    });
    observador.observe(cuadro.parentElement ?? cuadro);
    return () => observador.disconnect();
  }, [valor]);
  return (
    <textarea
      ref={ref}
      className={className ? `texto-que-crece ${className}` : "texto-que-crece"}
      rows={1}
      value={valor}
      onChange={(ev) => cambiar(unRenglon ? ev.target.value.replace(/\r?\n/g, " ") : ev.target.value)}
      onKeyDown={unRenglon ? (ev) => ev.key === "Enter" && ev.preventDefault() : undefined}
      enterKeyHint={unRenglon ? "next" : undefined}
      aria-label={etiqueta}
      placeholder={placeholder}
    />
  );
}
