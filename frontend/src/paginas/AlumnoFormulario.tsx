import { useEffect, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { Link as RouterLink, useLocation, useNavigate, useParams } from "react-router";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { alumnosApi, type Alumno, type DatosAlumno } from "../api/alumnos";
import { perfilesApi } from "../api/perfiles";
import CampoFecha from "../componentes/CampoFecha";
import Cargando from "../componentes/Cargando";
import Volver from "../componentes/Volver";
import { useCarga } from "../hooks/useCarga";
import { useEnvio } from "../hooks/useEnvio";
import { ETIQUETAS_CAMPO } from "../utils/alumnos";
import { hoyComoTexto } from "../utils/formato";

const VACIO: DatosAlumno = {
  nombre: "",
  apellido: "",
  dni: "",
  fechaNacimiento: "",
  telefono: "",
  email: "",
  profesion: "",
  perfilId: "",
  detallePerfil: "",
  lesiones: "",
  molestias: "",
  actividadLaboral: "",
  otrosDatos: "",
};

// Pasa la ficha que viene de la API al formato del formulario (null → texto vacío).
function datosDesdeAlumno(alumno: Alumno): DatosAlumno {
  return {
    nombre: alumno.nombre,
    apellido: alumno.apellido,
    dni: alumno.dni,
    fechaNacimiento: alumno.fechaNacimiento.slice(0, 10),
    telefono: alumno.telefono,
    email: alumno.email ?? "",
    profesion: alumno.profesion ?? "",
    perfilId: String(alumno.perfil.id),
    detallePerfil: alumno.detallePerfil ?? "",
    lesiones: alumno.lesiones ?? "",
    molestias: alumno.molestias ?? "",
    actividadLaboral: alumno.actividadLaboral ?? "",
    otrosDatos: alumno.otrosDatos ?? "",
  };
}

const CAMPOS_TEXTO_LARGO = ["lesiones", "molestias", "actividadLaboral", "otrosDatos"] as const;

// Campos de a dos o tres por fila, según el ancho (uno por fila en el celular).
const GRILLA = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(16.25rem, 100%), 1fr))", gap: 2 };

// Una tarjeta del formulario, con su título.
function Bloque({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <Card sx={{ mb: 2 }}>
      <CardContent>
        <Typography variant="h2" sx={{ mb: 2.5 }}>
          {titulo}
        </Typography>
        <Stack spacing={2}>{children}</Stack>
      </CardContent>
    </Card>
  );
}

// Se usa para alta (/alumnos/nuevo) y para edición (/alumnos/:id/editar).
export default function AlumnoFormulario() {
  const { id } = useParams();
  const esEdicion = id !== undefined;
  const desdeInicio = useLocation().state?.desde === "inicio"; // "Nuevo alumno" de Inicio
  const navigate = useNavigate();

  const [datos, setDatos] = useState<DatosAlumno>(VACIO);
  const { datos: perfiles } = useCarga(() => perfilesApi.listar(), []);
  const [cargando, setCargando] = useState(esEdicion);
  const { guardando, error, setError, errores, enviar } = useEnvio();

  useEffect(() => {
    if (!esEdicion) return;
    alumnosApi
      .obtener(Number(id))
      .then((alumno) => setDatos(datosDesdeAlumno(alumno)))
      .catch((err: Error) => setError(err.message))
      .finally(() => setCargando(false));
  }, [esEdicion, id]);

  // Valor, cambio y mensajes de error de un campo, para pasarle a un TextField.
  function control(campo: keyof DatosAlumno, ayuda?: string) {
    const mensajes = errores[campo];
    return {
      name: campo,
      value: datos[campo],
      onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setDatos((anteriores) => ({ ...anteriores, [campo]: e.target.value })),
      error: Boolean(mensajes?.length),
      helperText: mensajes?.length ? mensajes.join(" ") : ayuda,
      fullWidth: true,
    };
  }

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    const guardado = await enviar(evento, async () => {
      const alumno = esEdicion ? await alumnosApi.actualizar(Number(id), datos) : await alumnosApi.crear(datos);
      navigate(`/alumnos/${alumno.id}`);
    });
    if (!guardado) window.scrollTo({ top: 0, behavior: "smooth" }); // el aviso de error está arriba de todo
  }

  if (cargando) {
    return <Cargando />;
  }

  const volverA = esEdicion ? `/alumnos/${id}` : desdeInicio ? "/" : "/alumnos";

  return (
    <section>
      <Volver a={volverA}>Volver</Volver>
      <Typography variant="h1" sx={{ mb: 2 }}>
        {esEdicion ? "Editar alumno" : "Nuevo alumno"}
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <form onSubmit={guardar} noValidate>
        <Bloque titulo="Datos personales">
          <Box sx={GRILLA}>
            <TextField label="Nombre" required {...control("nombre")} autoFocus />
            <TextField label="Apellido" required {...control("apellido")} />
            <TextField label="DNI" required {...control("dni", "Sin puntos")} slotProps={{ htmlInput: { inputMode: "numeric" } }} />
            <CampoFecha
              etiqueta="Fecha de nacimiento"
              obligatorio
              empezarPorAnio
              valor={datos.fechaNacimiento}
              onCambio={(valor) => setDatos((anteriores) => ({ ...anteriores, fechaNacimiento: valor }))}
              max={hoyComoTexto()}
              error={Boolean(errores.fechaNacimiento?.length)}
              ayuda={errores.fechaNacimiento?.join(" ")}
            />
            <TextField label="Teléfono" required type="tel" {...control("telefono", "Código de área sin 0 y número sin 15 (ej.: 341 6123456)")} />
            <TextField label="Email" type="email" {...control("email")} />
            <TextField label="Profesión" {...control("profesion")} />
          </Box>
        </Bloque>

        <Bloque titulo="Perfil">
          <Box sx={GRILLA}>
            <TextField select label="Tipo" required {...control("perfilId")}>
              <MenuItem value="" disabled>
                Elegí un tipo…
              </MenuItem>
              {perfiles?.map((perfil) => (
                <MenuItem key={perfil.id} value={String(perfil.id)}>
                  {perfil.nombre}
                </MenuItem>
              ))}
            </TextField>
          </Box>
          <TextField
            label="Detalle"
            multiline
            minRows={2}
            {...control("detallePerfil", "Ej.: deporte que practica, objetivo, lesión de la que se recupera")}
          />
        </Bloque>

        <Bloque titulo="Antecedentes y salud">
          {CAMPOS_TEXTO_LARGO.map((campo) => (
            <TextField key={campo} label={ETIQUETAS_CAMPO[campo]} multiline minRows={3} {...control(campo)} />
          ))}
        </Bloque>

        {/* Abajo a la derecha: Cancelar y después Guardar. */}
        <Stack direction="row" sx={{ justifyContent: "flex-end", flexWrap: "wrap", gap: 1 }}>
          <Button variant="outlined" component={RouterLink} to={volverA}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" disabled={guardando}>
            {guardando ? "Guardando…" : esEdicion ? "Guardar cambios" : "Crear alumno"}
          </Button>
        </Stack>
      </form>
    </section>
  );
}
