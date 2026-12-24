import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { alumnosApi, type AlumnoResumen } from "../api/alumnos";
import { pagosApi, type PagosAlumno } from "../api/pagos";
import Cargando from "../componentes/Cargando";
import FormularioPago from "../componentes/FormularioPago";
import Insignia from "../componentes/Insignia";
import Tarjeta from "../componentes/Tarjeta";
import Volver from "../componentes/Volver";
import { ETIQUETAS_ESTADO_CUOTA, textoPrecioPlan, textoVencimiento, tonoEstadoCuota } from "../utils/pagos";
import { nombreCompleto } from "../utils/alumnos";

// Cuántos alumnos se muestran como resultado de la búsqueda.
const MAXIMO_RESULTADOS = 8;

const GRIS = { color: "text.secondary" };

// Registrar pago desde la pantalla Membresías: primero se elige el alumno y después se carga el pago.
export default function PagoNuevo() {
  const navigate = useNavigate();
  const [buscar, setBuscar] = useState("");
  const [resultados, setResultados] = useState<AlumnoResumen[]>([]);
  const [alumno, setAlumno] = useState<AlumnoResumen | null>(null);
  const [datos, setDatos] = useState<PagosAlumno | null>(null);
  const [error, setError] = useState("");

  // Búsqueda de alumnos activos (300 ms después de la última tecla).
  useEffect(() => {
    if (alumno) return;
    const espera = setTimeout(() => {
      alumnosApi
        .listar({ buscar, estado: "activos", perfilId: "" })
        .then((lista) => setResultados(lista.slice(0, MAXIMO_RESULTADOS)))
        .catch((err: Error) => setError(err.message));
    }, 300);
    return () => clearTimeout(espera);
  }, [buscar, alumno]);

  useEffect(() => {
    if (!alumno) return;
    setDatos(null);
    pagosApi
      .obtener(alumno.id)
      .then(setDatos)
      .catch((err: Error) => setError(err.message));
  }, [alumno]);

  return (
    <section>
      <Volver a="/membresias">Membresías</Volver>
      <Typography variant="h1" sx={{ mb: 2 }}>
        Registrar pago
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {!alumno ? (
        <Tarjeta titulo="¿De qué alumno es el pago?">
          <TextField
            type="search"
            fullWidth
            placeholder="Buscar por nombre, apellido o DNI"
            value={buscar}
            onChange={(e) => setBuscar(e.target.value)}
            autoFocus
            slotProps={{ htmlInput: { "aria-label": "Buscar alumno" } }}
            sx={{ mb: 1.5 }}
          />
          {resultados.length === 0 ? (
            <Typography sx={GRIS}>No hay alumnos activos que coincidan.</Typography>
          ) : (
            <List disablePadding sx={{ border: 2, borderColor: "divider", borderRadius: 1, overflow: "hidden" }}>
              {resultados.map((resultado, i) => (
                <ListItemButton
                  key={resultado.id}
                  onClick={() => setAlumno(resultado)}
                  sx={{ gap: 1, flexWrap: "wrap", py: 1.25, ...(i > 0 && { borderTop: 1, borderColor: "divider" }) }}
                >
                  <strong>
                    {nombreCompleto(resultado)}
                  </strong>
                  <Box component="span" sx={GRIS}>
                    DNI {resultado.dni}
                  </Box>
                </ListItemButton>
              ))}
            </List>
          )}
        </Tarjeta>
      ) : (
        <Tarjeta>
          {/* Alumno elegido, con el estado de su cuota y su membresía; "Cambiar alumno" a la derecha. */}
          <Stack direction="row" sx={{ flexWrap: "wrap", justifyContent: "flex-end", alignItems: "flex-start", gap: 1, mb: 2 }}>
            <Box sx={{ mr: "auto" }}>
              <Typography variant="h2" sx={{ mb: 1 }}>
                {nombreCompleto(alumno)}
              </Typography>
              {datos && (
                <Stack direction="row" sx={{ alignItems: "center", flexWrap: "wrap", gap: 1.25 }}>
                  <Insignia tono={tonoEstadoCuota(datos.situacion.estado)}>{ETIQUETAS_ESTADO_CUOTA[datos.situacion.estado]}</Insignia>
                  {datos.situacion.vence && (
                    <span>{textoVencimiento(datos.situacion.estado, datos.situacion.vence, datos.situacion.diasRestantes)}</span>
                  )}
                  <Box component="span" sx={GRIS}>
                    {datos.plan ? `Membresía: ${datos.plan.nombre} (${textoPrecioPlan(datos.plan.precioMensual)})` : "Sin membresía asignada"}
                  </Box>
                </Stack>
              )}
            </Box>
            <Button size="small" onClick={() => setAlumno(null)}>
              Cambiar alumno
            </Button>
          </Stack>

          {!datos ? (
            <Cargando />
          ) : (
            <FormularioPago
              key={alumno.id}
              alumnoId={alumno.id}
              plan={datos.plan}
              inicioCuota={datos.situacion.inicioProximaCuota}
              cantidadAdeudadas={datos.situacion.cuotasAdeudadas.length}
              onGuardado={() => navigate("/membresias")}
              onCancelar={() => navigate("/membresias")}
            />
          )}
        </Tarjeta>
      )}
    </section>
  );
}
