import { useState, type ReactNode } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { alumnosApi } from "../api/alumnos";
import { pagosApi, type Pago } from "../api/pagos";
import { useCarga } from "../hooks/useCarga";
import { useListaCorta } from "../hooks/useListaCorta";
import { formatearFecha, formatearMoneda } from "../utils/formato";
import { ETIQUETAS_ESTADO_CUOTA, ETIQUETAS_MEDIO, linkWhatsApp, requiereAviso, tonoEstadoCuota } from "../utils/pagos";
import BotonVerTodos from "./BotonVerTodos";
import BotonWhatsApp from "./BotonWhatsApp";
import Cargando from "./Cargando";
import Desplegable from "./Desplegable";
import EnlaceDiscreto from "./EnlaceDiscreto";
import FormularioCorregirPago from "./FormularioCorregirPago";
import FormularioPago from "./FormularioPago";
import Insignia from "./Insignia";
import SelectorPlan from "./SelectorPlan";
import Tarjeta from "./Tarjeta";
import { useConfirmar } from "./Confirmar";

interface Props {
  alumno: { id: number; nombre: string; apellido: string; telefono: string; activo: boolean };
  onCambio: () => void; // para que la pantalla actualice el historial y el estado del alumno
  enFicha?: boolean; // true: sección desplegable de la ficha; false: abierta, en la pantalla de Membresías
}

function Contenedor({ enFicha, children }: { enFicha: boolean; children: ReactNode }) {
  return enFicha ? <Desplegable titulo="Membresía">{children}</Desplegable> : <Tarjeta>{children}</Tarjeta>;
}

const GRIS = { color: "text.secondary" };

// Membresía, estado de la cuota, deuda y pagos de un alumno.
export default function PagosAlumno({ alumno, onCambio, enFicha = true }: Props) {
  const confirmar = useConfirmar();
  const { datos, error, setError, recargar } = useCarga(() => pagosApi.obtener(alumno.id), [alumno.id]);
  const [registrando, setRegistrando] = useState(false);
  const [corrigiendo, setCorrigiendo] = useState<Pago | null>(null);
  const lista = useListaCorta(datos?.pagos ?? [], 3);

  async function planCambiado() {
    await recargar();
    onCambio();
  }

  // El alumno avisó que no sigue: las cuotas adeudadas no se le cobran.
  // Después se ofrece darlo de baja (si sigue activo, se le vuelven a acumular cuotas).
  async function anularDeuda() {
    if (!datos) return;
    const { cuotasAdeudadas, deudaTotal } = datos.situacion;
    const cantidad = `${cuotasAdeudadas.length} ${cuotasAdeudadas.length === 1 ? "cuota" : "cuotas"}`;
    const monto = Number(deudaTotal) > 0 ? ` (${formatearMoneda(deudaTotal)})` : "";
    const si = await confirmar({
      titulo: "¿Anular la deuda?",
      mensaje: `${cantidad}${monto}: no se le van a cobrar.`,
      textoConfirmar: "Anular deuda",
      peligro: true,
    });
    if (!si) return;
    try {
      await pagosApi.anularDeuda(alumno.id);
      if (
        alumno.activo &&
        (await confirmar({
          titulo: `¿Dar de baja a ${alumno.nombre} ${alumno.apellido}?`,
          mensaje: "Si sigue activo, se le van a volver a acumular cuotas.",
          textoConfirmar: "Dar de baja",
          textoCancelar: "Dejarlo activo",
        }))
      ) {
        await alumnosApi.cambiarEstado(alumno.id, false);
      }
      await recargar();
      onCambio();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo anular la deuda");
    }
  }

  async function eliminarPago(pago: Pago) {
    const si = await confirmar({
      titulo: "¿Eliminar el pago?",
      mensaje: `Pago de ${formatearMoneda(pago.importe)} del ${formatearFecha(pago.fecha)}. No se puede deshacer.`,
      textoConfirmar: "Eliminar",
      peligro: true,
    });
    if (!si) return;
    try {
      await pagosApi.eliminar(pago.id);
      setCorrigiendo(null);
      await recargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar el pago");
    }
  }

  async function pagoCorregido() {
    setCorrigiendo(null);
    await recargar();
    onCambio(); // la corrección queda en el historial de cambios
  }

  async function pagoRegistrado() {
    setRegistrando(false);
    await recargar();
  }

  if (!datos) {
    return (
      <Contenedor enFicha={enFicha}>
        <Cargando error={error} />
      </Contenedor>
    );
  }

  const { plan, situacion, pagos } = datos;
  const adeudadas = situacion.cuotasAdeudadas;
  // Solo se puede eliminar el pago de la última cuota (las cuotas se encadenan) o uno por otro concepto.
  const sePuedeEliminar = (pago: Pago) => !pago.cuotaId || pago.cuotaId === situacion.ultimaCuota?.id;

  return (
    <Contenedor enFicha={enFicha}>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Stack direction="row" sx={{ alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 2 }}>
        <SelectorPlan alumnoId={alumno.id} planActual={plan} onCambio={planCambiado} conEtiqueta={!enFicha}>
          <Insignia tono={tonoEstadoCuota(situacion.estado)}>{ETIQUETAS_ESTADO_CUOTA[situacion.estado]}</Insignia>
        </SelectorPlan>
        {enFicha && <EnlaceDiscreto a="/membresias">Ir a Membresías</EnlaceDiscreto>}
      </Stack>

      {requiereAviso(situacion.estado) && (
        <Box sx={{ mb: 1.5 }}>
          <BotonWhatsApp href={linkWhatsApp({ ...alumno, ...situacion, cantidadAdeudadas: adeudadas.length })}>Comunicarse vía WhatsApp</BotonWhatsApp>
        </Box>
      )}

      {/* La deuda en un recuadro rojo suave, con el detalle de cada cuota y "Anular deuda" a la derecha. */}
      {adeudadas.length > 0 && (
        <Stack
          direction="row"
          sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1, bgcolor: "var(--color-error-fondo)", borderRadius: 1, px: 1.5, py: 1, mb: 1.5 }}
        >
          <div>
            <Typography sx={{ mb: 0.5 }}>
              Debe {adeudadas.length} {adeudadas.length === 1 ? "cuota" : "cuotas"}
              {situacion.precioCuotaAdeudada ? (
                <>
                  : <strong>{formatearMoneda(situacion.deudaTotal)}</strong>
                </>
              ) : (
                <Box component="span" sx={GRIS}>
                  {" "}
                  (la membresía no tiene precio definido)
                </Box>
              )}
            </Typography>
            <Box component="ul" sx={{ m: 0, pl: 2.25, fontSize: "0.9rem", ...GRIS }}>
              {adeudadas.map((periodo) => (
                <li key={periodo.desde}>
                  Del {formatearFecha(periodo.desde)} al {formatearFecha(periodo.vence)}
                </li>
              ))}
            </Box>
          </div>
          <Button size="small" color="error" onClick={anularDeuda} sx={{ ml: "auto" }}>
            Anular deuda
          </Button>
        </Stack>
      )}

      {registrando ? (
        <FormularioPago
          alumnoId={alumno.id}
          plan={plan}
          inicioCuota={situacion.inicioProximaCuota}
          cantidadAdeudadas={adeudadas.length}
          onGuardado={pagoRegistrado}
          onCancelar={() => setRegistrando(false)}
        />
      ) : (
        <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
          <Button variant="contained" onClick={() => setRegistrando(true)}>
            Registrar pago
          </Button>
        </Stack>
      )}

      <Divider sx={{ borderBottomWidth: 2, my: 2 }} />

      {corrigiendo && (
        <FormularioCorregirPago key={corrigiendo.id} pago={corrigiendo} onGuardado={pagoCorregido} onCancelar={() => setCorrigiendo(null)} />
      )}

      {pagos.length === 0 ? (
        <Typography sx={GRIS}>Todavía no hay pagos registrados.</Typography>
      ) : (
        <>
          <TableContainer>
            <Table className="tabla">
              <TableHead>
                <TableRow>
                  <TableCell>Fecha</TableCell>
                  <TableCell>Concepto</TableCell>
                  <TableCell>Medio</TableCell>
                  <TableCell className="numero">Importe</TableCell>
                  <TableCell />
                </TableRow>
              </TableHead>
              <TableBody>
                {lista.visibles.map((pago) => (
                  <TableRow key={pago.id} hover>
                    <TableCell className="sin-salto">{formatearFecha(pago.fecha)}</TableCell>
                    <TableCell>
                      {pago.concepto}
                      {pago.cuota && (
                        <Box component="span" sx={GRIS}>
                          {" "}
                          ({formatearFecha(pago.cuota.desde)} al {formatearFecha(pago.cuota.vence)})
                        </Box>
                      )}
                    </TableCell>
                    <TableCell>{ETIQUETAS_MEDIO[pago.medio]}</TableCell>
                    <TableCell className="numero sin-salto">{formatearMoneda(pago.importe)}</TableCell>
                    <TableCell className="sin-salto" align="right">
                      <Button size="small" onClick={() => setCorrigiendo(pago)}>
                        Editar
                      </Button>
                      {sePuedeEliminar(pago) && (
                        <Button size="small" color="error" onClick={() => eliminarPago(pago)}>
                          Eliminar
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <BotonVerTodos lista={lista} />
        </>
      )}
    </Contenedor>
  );
}
