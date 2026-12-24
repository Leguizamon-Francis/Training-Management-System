import { useState, type FormEvent, type ReactNode } from "react";
import { Link as RouterLink } from "react-router";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useColorScheme } from "@mui/material/styles";
import { authApi } from "../api/auth";
import AccionesFormulario from "../componentes/AccionesFormulario";
import { IconoTema } from "../componentes/Iconos";
import { useEsDemo, useSesion } from "../componentes/Sesion";
import { useEnvio } from "../hooks/useEnvio";
import { mostrarErrores } from "../utils/errores";

type Dato = "nombre" | "email" | "password";

interface PropsFormulario {
  onListo: (mensaje: string) => void;
  onCancelar: () => void;
}

// Formulario de un dato, debajo de su fila: el error general arriba, los campos (de a dos en la compu) y los botones.
function Formulario({
  onSubmit,
  error,
  guardando,
  onCancelar,
  children,
}: {
  onSubmit: (evento: FormEvent<HTMLFormElement>) => void;
  error: string;
  guardando: boolean;
  onCancelar: () => void;
  children: ReactNode;
}) {
  return (
    <Stack component="form" spacing={2} noValidate onSubmit={onSubmit} sx={{ mt: 2 }}>
      {error && <Alert severity="error">{error}</Alert>}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" }, gap: 2 }}>{children}</Box>
      <AccionesFormulario>
        <Button variant="outlined" onClick={onCancelar}>
          Cancelar
        </Button>
        <Button type="submit" variant="contained" disabled={guardando}>
          {guardando ? "Guardando…" : "Guardar"}
        </Button>
      </AccionesFormulario>
    </Stack>
  );
}

// Campo de contraseña (actual, nueva o repetida).
function CampoClave(props: {
  etiqueta: string;
  valor: string;
  onCambio: (valor: string) => void;
  autoComplete: "current-password" | "new-password";
  errores?: string[];
  ayuda?: string;
}) {
  return (
    <TextField
      type="password"
      label={props.etiqueta}
      required
      value={props.valor}
      onChange={(e) => props.onCambio(e.target.value)}
      autoComplete={props.autoComplete}
      helperText={props.ayuda}
      {...mostrarErrores(props.errores)}
    />
  );
}

function FormularioNombre({ onListo, onCancelar }: PropsFormulario) {
  const { usuario, actualizarUsuario } = useSesion();
  const [nombre, setNombre] = useState(usuario?.nombre ?? "");
  const [actual, setActual] = useState("");
  const { guardando, error, errores, enviar } = useEnvio("No se pudo guardar el cambio");

  return (
    <Formulario
      error={error}
      guardando={guardando}
      onCancelar={onCancelar}
      onSubmit={(evento) =>
        enviar(evento, async () => {
          actualizarUsuario((await authApi.cambiarNombre(nombre, actual)).usuario);
          onListo("El nombre se cambió.");
        })
      }
    >
      <TextField label="Nombre de usuario" required value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" autoFocus {...mostrarErrores(errores.nombre)} />
      <CampoClave etiqueta="Contraseña actual" valor={actual} onCambio={setActual} autoComplete="current-password" errores={errores.actual} />
    </Formulario>
  );
}

function FormularioEmail({ onListo, onCancelar }: PropsFormulario) {
  const { usuario, actualizarUsuario } = useSesion();
  const [email, setEmail] = useState(usuario?.email ?? "");
  const [actual, setActual] = useState("");
  const { guardando, error, errores, enviar } = useEnvio("No se pudo guardar el cambio");

  return (
    <Formulario
      error={error}
      guardando={guardando}
      onCancelar={onCancelar}
      onSubmit={(evento) =>
        enviar(evento, async () => {
          actualizarUsuario((await authApi.cambiarEmail(email, actual)).usuario);
          onListo("El email se cambió. La próxima vez ingresá con el nuevo.");
        })
      }
    >
      <TextField type="email" label="Email nuevo" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" autoFocus {...mostrarErrores(errores.email)} />
      <CampoClave etiqueta="Contraseña actual" valor={actual} onCambio={setActual} autoComplete="current-password" errores={errores.actual} />
    </Formulario>
  );
}

// Las demás sesiones abiertas (ej.: en otra computadora) se cierran al cambiar la contraseña.
function FormularioPassword({ onListo, onCancelar }: PropsFormulario) {
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [repeticion, setRepeticion] = useState("");
  const { guardando, error, errores, setErrores, enviar } = useEnvio("No se pudo guardar el cambio");

  return (
    <Formulario
      error={error}
      guardando={guardando}
      onCancelar={onCancelar}
      onSubmit={(evento) => {
        if (nueva !== repeticion) {
          evento.preventDefault();
          setErrores({ repeticion: ["Las contraseñas no coinciden"] });
          return;
        }
        enviar(evento, async () => {
          await authApi.cambiarPassword(actual, nueva);
          onListo("La contraseña se cambió. Si había otra sesión abierta, se cerró.");
        });
      }}
    >
      {/* La actual ocupa su fila; la nueva y su repetición, una al lado de la otra. */}
      <Box sx={{ gridColumn: "1 / -1", display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" }, gap: 2 }}>
        <CampoClave etiqueta="Contraseña actual" valor={actual} onCambio={setActual} autoComplete="current-password" errores={errores.actual} />
      </Box>
      <CampoClave
        etiqueta="Contraseña nueva"
        valor={nueva}
        onCambio={setNueva}
        autoComplete="new-password"
        errores={errores.nueva}
        ayuda="Al menos 8 caracteres"
      />
      <CampoClave etiqueta="Repetir contraseña nueva" valor={repeticion} onCambio={setRepeticion} autoComplete="new-password" errores={errores.repeticion} />
    </Formulario>
  );
}

interface PropsFila {
  etiqueta: string;
  valor?: string;
  boton: ReactNode;
  children?: ReactNode; // el formulario abierto, debajo
}

// Un dato con su botón a la derecha. Si el botón no entra al lado, baja, pero sigue a la derecha.
function Fila({ etiqueta, valor, boton, children }: PropsFila) {
  return (
    <Box sx={{ py: 1.5, borderTop: 2, borderColor: "divider", "&:first-of-type": { borderTop: 0, pt: 0 }, "&:last-of-type": { pb: 0 } }}>
      <Stack direction="row" sx={{ flexWrap: "wrap", alignItems: "center", gap: 1 }}>
        <Typography sx={{ mr: "auto" }}>
          {valor === undefined ? (
            etiqueta
          ) : (
            <>
              <Box component="span" sx={{ color: "text.secondary" }}>
                {etiqueta}:
              </Box>{" "}
              {valor}
            </>
          )}
        </Typography>
        <Box sx={{ ml: "auto" }}>{boton}</Box>
      </Stack>
      {children}
    </Box>
  );
}

// Botón "Cambiar" de un dato de la cuenta. En la demo se ve pero muestra un aviso (ver Layout).
function BotonCambiar({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="outlined" onClick={onClick} data-no-en-demo>
      Cambiar
    </Button>
  );
}

function Seccion({ children }: { children: ReactNode }) {
  return (
    <Card sx={{ mb: 2 }}>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

// Datos de la cuenta: cada uno se cambia con su propio formulario, que se abre en la misma fila.
export default function Configuracion() {
  const { usuario } = useSesion();
  const esDemo = useEsDemo(); // en la demo el email no se muestra
  const [abierto, setAbierto] = useState<Dato | null>(null);
  const [mensaje, setMensaje] = useState("");
  // El tema lo maneja Material UI (ver src/tema.ts): lo guarda en este navegador y lo aplica a toda la app.
  const { mode, setMode } = useColorScheme();
  const oscuro = mode !== "light";
  const ayudaTema = oscuro ? "Desactivar el modo oscuro" : "Activar el modo oscuro";

  function abrir(dato: Dato) {
    setMensaje("");
    setAbierto(dato);
  }

  const formulario = {
    onListo: (texto: string) => {
      setAbierto(null);
      setMensaje(texto);
    },
    onCancelar: () => setAbierto(null),
  };

  // Con el formulario abierto, el botón "Cambiar" de esa fila no se muestra.
  const botonDe = (dato: Dato) => (abierto === dato ? null : <BotonCambiar onClick={() => abrir(dato)} />);

  return (
    <section>
      <Typography variant="h1" sx={{ mb: 2 }}>
        Configuración
      </Typography>
      {mensaje && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {mensaje}
        </Alert>
      )}

      <Seccion>
        <Fila etiqueta="Nombre de usuario" valor={usuario?.nombre ?? ""} boton={botonDe("nombre")}>
          {abierto === "nombre" && <FormularioNombre {...formulario} />}
        </Fila>
        <Fila etiqueta="Email" valor={esDemo ? "••••••••" : (usuario?.email ?? "")} boton={botonDe("email")}>
          {abierto === "email" && <FormularioEmail {...formulario} />}
        </Fila>
        <Fila etiqueta="Contraseña" valor="••••••••" boton={botonDe("password")}>
          {abierto === "password" && <FormularioPassword {...formulario} />}
        </Fila>
      </Seccion>

      <Seccion>
        <Fila
          etiqueta="Modo oscuro"
          valor={oscuro ? "Activado" : "Desactivado"}
          boton={
            <Button variant="outlined" onClick={() => setMode(oscuro ? "light" : "dark")} aria-label={ayudaTema} title={ayudaTema} sx={{ minWidth: 0 }}>
              <IconoTema />
            </Button>
          }
        />
      </Seccion>

      <Seccion>
        <Fila
          etiqueta="Perfiles de los alumnos"
          boton={
            <Button variant="outlined" component={RouterLink} to="/configuracion/perfiles">
              Configurar
            </Button>
          }
        />
      </Seccion>

      <Seccion>
        <Fila
          etiqueta="Eliminar un alumno y todos sus datos"
          boton={
            <Button variant="outlined" component={RouterLink} to="/configuracion/eliminar-alumno">
              Eliminar alumno
            </Button>
          }
        />
      </Seccion>
    </section>
  );
}
