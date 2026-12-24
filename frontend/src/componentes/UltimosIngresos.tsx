import { Link as RouterLink } from "react-router";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { pagosApi } from "../api/pagos";
import { useCarga } from "../hooks/useCarga";
import { useListaCorta } from "../hooks/useListaCorta";
import { formatearFecha, formatearMoneda } from "../utils/formato";
import { ETIQUETAS_MEDIO } from "../utils/pagos";
import BotonVerTodos from "./BotonVerTodos";
import EnlaceDiscreto from "./EnlaceDiscreto";
import Tarjeta from "./Tarjeta";
import { nombreCompleto } from "../utils/alumnos";

// Lista "Últimos ingresos" de la pantalla Membresías: los 20 pagos más recientes de todos los alumnos
// (el resto, en Historial de ingresos).
export default function UltimosIngresos() {
  const { datos: pagos, error } = useCarga(() => pagosApi.ultimos(20), []);
  const lista = useListaCorta(pagos ?? [], 3);

  return (
    <Tarjeta titulo="Últimos ingresos" sx={{ mt: 3 }}>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      {pagos &&
        (pagos.length === 0 ? (
          <Typography sx={{ color: "text.secondary" }}>Todavía no hay pagos registrados.</Typography>
        ) : (
          <>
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
                  {lista.visibles.map((pago) => (
                    <TableRow key={pago.id} hover>
                      <TableCell className="sin-salto">{formatearFecha(pago.fecha)}</TableCell>
                      <TableCell>
                        <Link component={RouterLink} to={`/membresias/alumnos/${pago.alumno.id}`} className="enlace-fila">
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
            <BotonVerTodos lista={lista} />
            {lista.abierta && (
              <Box sx={{ mt: 1.5 }}>
                <EnlaceDiscreto a="/membresias/ingresos">Ver el historial completo en Historial de ingresos</EnlaceDiscreto>
              </Box>
            )}
          </>
        ))}
    </Tarjeta>
  );
}
