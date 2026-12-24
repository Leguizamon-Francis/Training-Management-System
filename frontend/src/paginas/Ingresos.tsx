import { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { pagosApi, type ReporteIngresos } from "../api/pagos";
import CampoFecha from "../componentes/CampoFecha";
import Tarjeta from "../componentes/Tarjeta";
import Volver from "../componentes/Volver";
import { fechaComoTexto, formatearFecha, formatearMoneda, hoyComoTexto, nombreDelMes } from "../utils/formato";
import { ETIQUETAS_MEDIO } from "../utils/pagos";
import { nombreCompleto } from "../utils/alumnos";

function rangoMesActual() {
  const hoy = hoyComoTexto();
  return { desde: `${hoy.slice(0, 7)}-01`, hasta: hoy };
}

function rangoMesAnterior() {
  const hoy = new Date();
  return {
    desde: fechaComoTexto(new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1)),
    hasta: fechaComoTexto(new Date(hoy.getFullYear(), hoy.getMonth(), 0)),
  };
}

function rangoAnioActual() {
  const hoy = hoyComoTexto();
  return { desde: `${hoy.slice(0, 4)}-01-01`, hasta: hoy };
}

const FECHA_VALIDA = /^\d{4}-\d{2}-\d{2}$/;

// Un total del período: el título arriba y el monto abajo, centrados. El total general se distingue solo por el
// color del monto (un borde de color se confundiría con algo seleccionado).
function Total({ titulo, monto, principal = false }: { titulo: string; monto: string; principal?: boolean }) {
  return (
    <Card sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 0.5, p: 2, textAlign: "center" }}>
      <Typography sx={{ color: "text.secondary" }}>{titulo}</Typography>
      <Typography component="strong" sx={{ fontSize: "1.2rem", fontWeight: 700, ...(principal && { color: "primary.main" }) }}>
        {formatearMoneda(monto)}
      </Typography>
    </Card>
  );
}

export default function Ingresos() {
  const [rango, setRango] = useState(rangoMesActual);
  const [reporte, setReporte] = useState<ReporteIngresos | null>(null);
  const [error, setError] = useState("");

  // Se consulta cuando las dos fechas están completas (mientras se escribe una, no).
  useEffect(() => {
    if (!FECHA_VALIDA.test(rango.desde) || !FECHA_VALIDA.test(rango.hasta)) return;
    pagosApi
      .ingresos(rango.desde, rango.hasta)
      .then((datos) => {
        setReporte(datos);
        setError("");
      })
      .catch((err: Error) => setError(err.message));
  }, [rango]);

  return (
    <section>
      <Volver a="/membresias">Membresías</Volver>
      <Typography variant="h1" sx={{ mb: 2 }}>
        Ingresos
      </Typography>

      {/* Período: las dos fechas y, al lado, los atajos más usados. */}
      <Stack direction="row" sx={{ alignItems: "flex-start", flexWrap: "wrap", gap: 1.5, mb: 2 }}>
        <Box sx={{ width: { xs: "100%", sm: "11.5rem" } }}>
          <CampoFecha etiqueta="Desde" valor={rango.desde} onCambio={(desde) => setRango((r) => ({ ...r, desde }))} />
        </Box>
        <Box sx={{ width: { xs: "100%", sm: "11.5rem" } }}>
          <CampoFecha etiqueta="Hasta" valor={rango.hasta} onCambio={(hasta) => setRango((r) => ({ ...r, hasta }))} />
        </Box>
        <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1, width: { xs: "100%", sm: "auto" } }}>
          <Button variant="outlined" onClick={() => setRango(rangoMesActual())} sx={{ flex: { xs: 1, sm: "0 0 auto" } }}>
            Este mes
          </Button>
          <Button variant="outlined" onClick={() => setRango(rangoMesAnterior())} sx={{ flex: { xs: 1, sm: "0 0 auto" } }}>
            Mes anterior
          </Button>
          <Button variant="outlined" onClick={() => setRango(rangoAnioActual())} sx={{ flex: { xs: 1, sm: "0 0 auto" } }}>
            Este año
          </Button>
        </Stack>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {reporte && (
        <>
          <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(10rem, 1fr))", gap: 1.5, mb: 2 }}>
            <Total titulo={`Total (${reporte.cantidad} ${reporte.cantidad === 1 ? "pago" : "pagos"})`} monto={reporte.totales.total} principal />
            <Total titulo="Efectivo" monto={reporte.totales.efectivo} />
            <Total titulo="Transferencia" monto={reporte.totales.transferencia} />
            <Total titulo="Otros conceptos" monto={reporte.totales.otros} />
          </Box>

          {reporte.porMes.length > 1 && (
            <Tarjeta titulo="Por mes">
              <TableContainer>
                <Table className="tabla">
                  <TableHead>
                    <TableRow>
                      <TableCell>Mes</TableCell>
                      <TableCell className="numero">Efectivo</TableCell>
                      <TableCell className="numero">Transferencia</TableCell>
                      <TableCell className="numero">Total</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {reporte.porMes.map((fila) => (
                      <TableRow key={fila.mes} hover>
                        <TableCell sx={{ "&::first-letter": { textTransform: "uppercase" } }}>{nombreDelMes(fila.mes)}</TableCell>
                        <TableCell className="numero">{formatearMoneda(fila.efectivo)}</TableCell>
                        <TableCell className="numero">{formatearMoneda(fila.transferencia)}</TableCell>
                        <TableCell className="numero">
                          <strong>{formatearMoneda(fila.total)}</strong>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Tarjeta>
          )}

          <Tarjeta titulo="Detalle de pagos">
            {reporte.pagos.length === 0 ? (
              <Typography sx={{ color: "text.secondary" }}>No hay pagos en este período.</Typography>
            ) : (
              <TableContainer>
                <Table className="tabla">
                  <TableHead>
                    <TableRow>
                      <TableCell>Fecha</TableCell>
                      <TableCell>Alumno</TableCell>
                      <TableCell>Concepto</TableCell>
                      <TableCell>Medio</TableCell>
                      <TableCell className="numero">Importe</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {reporte.pagos.map((pago) => (
                      <TableRow key={pago.id} hover>
                        <TableCell className="sin-salto">{formatearFecha(pago.fecha)}</TableCell>
                        <TableCell>
                          <Link component={RouterLink} to={`/membresias/alumnos/${pago.alumno.id}`} state={{ desde: "ingresos" }} className="enlace-fila">
                            {nombreCompleto(pago.alumno)}
                          </Link>
                        </TableCell>
                        <TableCell>{pago.concepto}</TableCell>
                        <TableCell>{ETIQUETAS_MEDIO[pago.medio]}</TableCell>
                        <TableCell className="numero sin-salto">{formatearMoneda(pago.importe)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Tarjeta>
        </>
      )}
    </section>
  );
}
