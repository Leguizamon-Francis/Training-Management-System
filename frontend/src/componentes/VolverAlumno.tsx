import { useLocation } from "react-router";
import Volver from "./Volver";
import { nombreCompleto } from "../utils/alumnos";

interface Props {
  alumno: { id: number; nombre: string; apellido: string };
  a: string; // a dónde vuelve normalmente
  texto: string;
}

// Enlace para volver de las pantallas de un alumno (membresía, asistencias, evaluaciones, rutinas). Si se llegó
// desde un cuadro del resumen de su ficha, vuelve a la ficha.
export default function VolverAlumno({ alumno, a, texto }: Props) {
  const desdeFicha = useLocation().state?.desde === "ficha";
  return desdeFicha ? (
    <Volver a={`/alumnos/${alumno.id}`}>
      {nombreCompleto(alumno)}
    </Volver>
  ) : (
    <Volver a={a}>{texto}</Volver>
  );
}
