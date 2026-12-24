import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router";
import Cargando from "./componentes/Cargando";
import Layout from "./componentes/Layout";
import RutaProtegida from "./componentes/RutaProtegida";
import { ProveedorConfirmar } from "./componentes/Confirmar";
import { ProveedorSesion } from "./componentes/Sesion";

// Cada pantalla se descarga recién la primera vez que se abre (el editor de rutinas, por ejemplo, trae pdf.js, de
// más de 1 MB): así la primera carga es liviana. Mientras llega, el Layout muestra "Cargando…" sin perder el menú.
const AlumnoEvaluaciones = lazy(() => import("./paginas/AlumnoEvaluaciones"));
const AlumnoFicha = lazy(() => import("./paginas/AlumnoFicha"));
const AlumnoFormulario = lazy(() => import("./paginas/AlumnoFormulario"));
const Alumnos = lazy(() => import("./paginas/Alumnos"));
const Asistencias = lazy(() => import("./paginas/Asistencias"));
const AsistenciasAlumno = lazy(() => import("./paginas/AsistenciasAlumno"));
const Configuracion = lazy(() => import("./paginas/Configuracion"));
const EditorRutina = lazy(() => import("./paginas/EditorRutina"));
const EliminarAlumno = lazy(() => import("./paginas/EliminarAlumno"));
const EvaluacionDetalle = lazy(() => import("./paginas/EvaluacionDetalle"));
const EvaluacionFormulario = lazy(() => import("./paginas/EvaluacionFormulario"));
const Evaluaciones = lazy(() => import("./paginas/Evaluaciones"));
const GestionPlanes = lazy(() => import("./paginas/GestionPlanes"));
const Ingresos = lazy(() => import("./paginas/Ingresos"));
const Inicio = lazy(() => import("./paginas/Inicio"));
const Login = lazy(() => import("./paginas/Login"));
const OlvidePassword = lazy(() => import("./paginas/OlvidePassword"));
const PagoNuevo = lazy(() => import("./paginas/PagoNuevo"));
const Pagos = lazy(() => import("./paginas/Pagos"));
const PagosDeAlumno = lazy(() => import("./paginas/PagosDeAlumno"));
const Perfiles = lazy(() => import("./paginas/Perfiles"));
const Pruebas = lazy(() => import("./paginas/Pruebas"));
const RegistrarAsistencia = lazy(() => import("./paginas/RegistrarAsistencia"));
const RestablecerPassword = lazy(() => import("./paginas/RestablecerPassword"));
const RutinaAlumno = lazy(() => import("./paginas/RutinaAlumno"));
const Rutinas = lazy(() => import("./paginas/Rutinas"));
const RutinasAlumno = lazy(() => import("./paginas/RutinasAlumno"));

// Direcciones viejas guardadas, que llevan a las nuevas: Membresías antes estaba en /pagos (e Ingresos en
// /ingresos), y las evaluaciones de un alumno en /alumnos/:id/evaluaciones.
const DIRECCIONES_VIEJAS: [RegExp, string][] = [
  [/^\/ingresos/, "/membresias/ingresos"],
  [/^\/pagos/, "/membresias"],
  [/^\/alumnos\/(\d+)\/evaluaciones/, "/evaluaciones/alumnos/$1"],
];

function DireccionVieja() {
  const { pathname } = useLocation();
  const [vieja, nueva] = DIRECCIONES_VIEJAS.find(([patron]) => patron.test(pathname)) ?? [/^/, ""];
  return <Navigate to={pathname.replace(vieja, nueva) || "/"} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <ProveedorSesion>
        <ProveedorConfirmar>
          <Suspense
            fallback={
              <div className="contenedor">
                <Cargando />
              </div>
            }
          >
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/olvide-password" element={<OlvidePassword />} />
              <Route path="/restablecer-password" element={<RestablecerPassword />} />
              {/* Rutina que el alumno completa desde el celular con el link del profesor, sin usuario. */}
              <Route path="/r/:centro/:link" element={<RutinaAlumno />} />

              <Route element={<RutaProtegida />}>
                <Route element={<Layout />}>
                  <Route index element={<Inicio />} />
                  <Route path="alumnos" element={<Alumnos />} />
                  <Route path="alumnos/nuevo" element={<AlumnoFormulario />} />
                  <Route path="alumnos/:id" element={<AlumnoFicha />} />
                  <Route path="alumnos/:id/editar" element={<AlumnoFormulario />} />
                  <Route path="alumnos/:id/evaluaciones/*" element={<DireccionVieja />} />
                  <Route path="evaluaciones/alumnos/:id" element={<AlumnoEvaluaciones />} />
                  <Route path="evaluaciones/alumnos/:id/nueva" element={<EvaluacionFormulario />} />
                  <Route path="evaluaciones" element={<Evaluaciones />} />
                  <Route path="evaluaciones/configuracion" element={<Pruebas />} />
                  <Route path="evaluaciones/:evaluacionId" element={<EvaluacionDetalle />} />
                  <Route path="evaluaciones/:evaluacionId/editar" element={<EvaluacionFormulario />} />
                  <Route path="membresias" element={<Pagos />} />
                  <Route path="membresias/nuevo" element={<PagoNuevo />} />
                  <Route path="membresias/alumnos/:id" element={<PagosDeAlumno />} />
                  <Route path="membresias/configuracion" element={<GestionPlanes />} />
                  <Route path="membresias/ingresos" element={<Ingresos />} />
                  <Route path="pagos/*" element={<DireccionVieja />} />
                  <Route path="ingresos" element={<DireccionVieja />} />
                  <Route path="rutinas" element={<Rutinas />} />
                  <Route path="rutinas/:alumnoId" element={<RutinasAlumno />} />
                  <Route path="rutinas/sin-alumno/nueva" element={<EditorRutina />} />
                  <Route path="rutinas/:alumnoId/nueva" element={<EditorRutina />} />
                  <Route path="rutinas/editar/:rutinaId" element={<EditorRutina />} />
                  <Route path="asistencias" element={<Asistencias />} />
                  <Route path="asistencias/registrar" element={<RegistrarAsistencia />} />
                  <Route path="asistencias/:alumnoId" element={<AsistenciasAlumno />} />
                  <Route path="configuracion" element={<Configuracion />} />
                  <Route path="configuracion/eliminar-alumno" element={<EliminarAlumno />} />
                  <Route path="configuracion/perfiles" element={<Perfiles />} />
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </ProveedorConfirmar>
      </ProveedorSesion>
    </BrowserRouter>
  );
}
