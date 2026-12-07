import { ErrorApi, pedir } from "./cliente";

// Rutina que el alumno completa desde el celular con un link, sin usuario (/r/:centro/:link).
// Cada dato de la estructura es el NOMBRE del campo de la planilla; lo escrito está en `valores` y lo que calcula el
// sistema (solo en "Modelo Rutina 3") en `calculados`.

export type ClaveSemana = "series" | "reps" | "rpe" | "kgsSugeridos" | "kgs" | "anotaciones" | "correcciones";

// "Planilla 6 semanas"
export interface EjercicioPlanilla {
  descanso: string;
  numero: string;
  ejercicio: string;
  video: string; // link de YouTube (solo lo cambia el profesor)
  notas: string;
  rm: string;
  semanas: Record<ClaveSemana, string[]>[]; // dos campos (dos renglones) o uno, según la columna
}

// "Modelo Rutina 3"
export interface SemanaModelo3 {
  series: string;
  repeticiones: string;
  peso: string;
}

export interface EjercicioModelo3 {
  bloque: string;
  ejercicio: string;
  video: string; // link de YouTube (solo lo cambia el profesor)
  semanas: SemanaModelo3[]; // 4; las cuentas usan la última
  volumen: string; // calculado
  descanso: string;
  info: string;
  completado: string;
  intensidad: string;
}

export interface DiaModelo3 {
  titulo: string;
  totales: { ejercicios: string; series: string; volumen: string; progreso: string }; // calculados
  ejercicios: EjercicioModelo3[];
}

interface Comun {
  nombre: string | null;
  deporte: string | null;
  desde: string; // aaaa-mm-dd
  hasta: string;
  valores: Record<string, string>;
  calculados: Record<string, string>;
}

export type RutinaParaAlumno =
  | (Comun & { modelo: "PLANILLA_6_SEMANAS"; dias: { titulo: string; ejercicios: EjercicioPlanilla[] }[] })
  | (Comun & { modelo: "MODELO_RUTINA_3"; dias: DiaModelo3[]; bloques: string[]; marcado: string });

const ruta = (centro: string, link: string) => `/publico/rutinas/${encodeURIComponent(centro)}/${encodeURIComponent(link)}`;

export const rutinaAlumnoApi = {
  obtener: (centro: string, link: string) => pedir<RutinaParaAlumno>(ruta(centro, link)),

  // keepalive: el pedido termina aunque el alumno cierre la página o cambie de aplicación justo después de escribir.
  // Devuelve las cuentas con lo recién guardado.
  guardar: async (centro: string, link: string, cambios: Record<string, string>) => {
    let respuesta: Response;
    try {
      respuesta = await fetch(`/api${ruta(centro, link)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cambios }),
        keepalive: true,
      });
    } catch {
      throw new ErrorApi("No se pudo conectar con el servidor", 0);
    }
    const cuerpo = await respuesta.json().catch(() => null);
    if (!respuesta.ok) throw new ErrorApi(cuerpo?.error ?? "No se pudo guardar", respuesta.status);
    return (cuerpo?.calculados ?? {}) as Record<string, string>;
  },
};
