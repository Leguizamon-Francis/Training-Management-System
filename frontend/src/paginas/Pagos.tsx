import { useState, type MouseEvent } from "react";
import { Link as RouterLink } from "react-router";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Link from "@mui/material/Link";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { pagosApi, type EstadoCuotaAlumno } from "../api/pagos";
import BotonVerTodos from "../componentes/BotonVerTodos";
import BotonWhatsApp from "../componentes/BotonWhatsApp";
import FiltroChips from "../componentes/FiltroChips";
import Insignia from "../componentes/Insignia";
import Tarjeta from "../componentes/Tarjeta";
import UltimosIngresos from "../componentes/UltimosIngresos";
import { useCarga } from "../hooks/useCarga";
import { useListaCorta } from "../hooks/useListaCorta";
import { formatearFecha, formatearMoneda } from "../utils/formato";
import { ETIQUETAS_ESTADO_CUOTA, linkWhatsApp, requiereAviso, textoVencimiento, tonoEstadoCuota } from "../utils/pagos";
import { nombreCompleto } from "../utils/alumnos";

type Filtro = "TODOS" | "VENCIDA" | "POR_VENCER" | "SIN_PAGOS" | "AL_DIA" | "INACTIVOS";

const FILTROS: { valor: Filtro; etiqueta: string; cumple: (fila: EstadoCuotaAlumno) => boolean }[] = [
  { valor: "TODOS", etiqueta: "Todos", cumple: (f) => f.activo },
  { valor: "VENCIDA", etiqueta: "Vencidas", cumple: (f) => f.activo && f.estado === "VENCIDA" },
  { valor: "POR_VENCER", etiqueta: "Por vencer", cumple: (f) => f.activo && f.estado === "POR_VENCER" },
  { valor: "SIN_PAGOS", etiqueta: "Sin pagos", cumple: (f) => f.activo && f.estado === "SIN_PAGOS" },
  { valor: "AL_DIA", etiqueta: "Al día", cumple: (f) => f.activo && f.estado === "AL_DIA" },
  { valor: "INACTIVOS", etiqueta: "Inactivos", cumple: (f) => !f.activo },
];

const GRIS = { color: "text.secondary" };

// Botones de abajo: en la computadora, los tres en una fila; en el celular, "Registrar pago" a lo ancho y los
// otros dos en el menú "⋯".
function Acciones() {
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  return (
    <Stack direction="row" sx={{ justifyContent: "flex-end", gap: 1, mt: 1, mb: 2 }}>
      <Button variant="outlined" component={RouterLink} to="/membresias/ingresos" sx={{ display: { xs: "none", md: "inline-flex" } }}>
        Historial de ingresos
      </Button>
      <Button variant="contained" component={RouterLink} to="/membresias/nuevo" sx={{ flex: { xs: 1, md: "0 0 auto" } }}>
        Registrar pago
      </Button>
      <Button variant="outlined" component={RouterLink} to="/membresias/configuracion" sx={{ display: { xs: "none", md: "inline-flex" } }}>
        Configurar membresías
      </Button>
      <IconButton
        aria-label="Más opciones"
        onClick={(e: MouseEvent<HTMLElement>) => setMenu(e.currentTarget)}
        sx={{ display: { xs: "inline-flex", md: "none" }, border: 2, borderColor: "divider", borderRadius: 1, px: 2, fontSize: "1.25rem", lineHeight: 1 }}
      >
        ⋯
      </IconButton>
      <Menu anchorEl={menu} open={Boolean(menu)} onClose={() => setMenu(null)} anchorOrigin={{ vertical: "bottom", horizontal: "right" }} transformOrigin={{ vertical: "top", horizontal: "right" }}>
        <MenuItem component={RouterLink} to="/membresias/ingresos" sx={{ py: 1.5 }}>
          Historial de ingresos
        </MenuItem>
        <MenuItem component={RouterLink} to="/membresias/configuracion" sx={{ py: 1.5 }}>
          Configurar membresías
        </MenuItem>
      </Menu>
    </Stack>
  );
}

// Estado de las cuotas de los alumnos activos; los dados de baja, aparte, en "Inactivos" (no acumulan deuda).
// El backend ya los ordena: lo urgente primero.
export default function Pagos() {
  const { datos: filas, error } = useCarga(() => pagosApi.estadoCuotas(), []);
  const [filtro, setFiltro] = useState<Filtro>("TODOS");

  const criterio = FILTROS.find((f) => f.valor === filtro)!;
  const visibles = filas?.filter(criterio.cumple) ?? [];
  const lista = useListaCorta(visibles, 3);

  return (
    <section>
      <Typography variant="h1" sx={{ mb: 2 }}>
        Membresías
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* En un recuadro, igual que "Últimos ingresos", para que las dos listas se vean iguales. */}
      {filas && (
        <Tarjeta titulo="Estado de las cuotas">
          <FiltroChips
            opciones={FILTROS.map((f) => ({ valor: f.valor, etiqueta: `${f.etiqueta} (${filas.filter(f.cumple).length})` }))}
            valor={filtro}
            onCambio={setFiltro}
            ayuda="Filtrar por estado de la cuota"
          />

          {visibles.length === 0 ? (
            <Typography sx={GRIS}>No hay alumnos en esta categoría.</Typography>
          ) : (
            <>
              {/* tabla-cuotas: en el celular cada alumno ocupa dos líneas (ver estilos.css). */}
              <TableContainer>
                <Table className="tabla tabla-cuotas">
                  <TableHead>
                    <TableRow>
                      <TableCell>Alumno</TableCell>
                      <TableCell>Membresía</TableCell>
                      <TableCell>Estado</TableCell>
                      <TableCell>Vencimiento</TableCell>
                      <TableCell className="numero">Deuda</TableCell>
                      <TableCell />
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {lista.visibles.map((fila) => {
                      const debe = fila.cantidadAdeudadas > 0;
                      return (
                        <TableRow key={fila.id} hover>
                          <TableCell>
                            <Link component={RouterLink} to={`/membresias/alumnos/${fila.id}`} className="enlace-fila">
                              {nombreCompleto(fila)}
                            </Link>
                          </TableCell>
                          <TableCell className="celda-membresia">{fila.plan ?? <Box component="span" sx={GRIS}>Sin membresía</Box>}</TableCell>
                          <TableCell className="celda-estado">
                            {fila.activo ? (
                              <Insignia tono={tonoEstadoCuota(fila.estado)}>{ETIQUETAS_ESTADO_CUOTA[fila.estado]}</Insignia>
                            ) : (
                              <Insignia>Inactivo</Insignia>
                            )}
                          </TableCell>
                          {/* En el celular se ve una sola de estas dos: la deuda si hay, y si no el vencimiento. */}
                          <TableCell className={debe ? "oculta-celular" : undefined}>
                            {fila.activo ? (
                              textoVencimiento(fila.estado, fila.vence, fila.diasRestantes) || <Box component="span" sx={GRIS}>—</Box>
                            ) : fila.vence ? (
                              `Última cuota: ${formatearFecha(fila.vence)}`
                            ) : (
                              <Box component="span" sx={GRIS}>
                                Sin pagos
                              </Box>
                            )}
                          </TableCell>
                          <TableCell className={`numero sin-salto${debe ? "" : " oculta-celular"}`}>
                            {Number(fila.deudaTotal) > 0 && formatearMoneda(fila.deudaTotal)}
                            {fila.cantidadAdeudadas > 0 && (
                              <Box component="span" sx={GRIS}>
                                {" "}
                                ({fila.cantidadAdeudadas} {fila.cantidadAdeudadas === 1 ? "cuota" : "cuotas"})
                              </Box>
                            )}
                            {Number(fila.deudaTotal) === 0 && fila.cantidadAdeudadas === 0 && (
                              <Box component="span" sx={GRIS}>
                                —
                              </Box>
                            )}
                          </TableCell>
                          <TableCell className="celda-acciones">
                            {fila.activo && requiereAviso(fila.estado) && (
                              <BotonWhatsApp href={linkWhatsApp(fila)} ayuda={`Avisar a ${fila.nombre} por WhatsApp`} soloIconoEnCelular>
                                WhatsApp
                              </BotonWhatsApp>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
              <BotonVerTodos lista={lista} textoCerrar="Ver menos" />
            </>
          )}
        </Tarjeta>
      )}

      <Acciones />

      <UltimosIngresos />
    </section>
  );
}
