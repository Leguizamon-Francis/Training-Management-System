import { useState } from "react";
import { Link as RouterLink, useLocation } from "react-router";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import CompartirRutina from "./CompartirRutina";
import { rutinasApi, type Rutina, type RutinaSuelta } from "../api/rutinas";
import { formatearFecha } from "../utils/formato";
import { ETIQUETAS_TIPO_BLOQUE, linkRutinaWhatsApp, MODELOS_PARA_ALUMNO, MODELOS_RUTINA } from "../utils/rutinas";

type Props =
  | { rutinas: Rutina[]; alumno: { nombre: string; telefono: string }; onEliminar?: (rutina: Rutina) => void }
  | { rutinas: RutinaSuelta[]; alumno: null; onEliminar?: (rutina: Rutina) => void }; // rutinas sin alumno

// Texto en gris dentro de una celda (ej.: "—" cuando no hay dato).
function Texto({ children }: { children: string }) {
  return <Box component="span" sx={{ color: "text.secondary" }}>{children}</Box>;
}

// WhatsApp no deja adjuntar archivos desde un link: se descarga el PDF y se arrastra al chat que se abre.
function descargar(url: string) {
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.click();
}

// Tabla de rutinas de un alumno (pantalla de Rutinas y ficha del alumno) o de las rutinas sin alumno.
// Si no se pasa onEliminar, no se muestra "Eliminar".
export default function ListaRutinas({ rutinas, alumno, onEliminar }: Props) {
  const origen = useLocation().state; // el editor lo devuelve al volver (ej.: hasta Inicio)
  const [compartiendo, setCompartiendo] = useState<number | null>(null); // rutina con la ventana del link abierta
  const [links, setLinks] = useState<Record<number, string | null>>({}); // links creados o cortados en esta pantalla
  const linkDe = (id: number) => (id in links ? links[id] : (rutinas.find((r) => r.id === id)?.linkAlumno ?? null));

  return (
    <TableContainer>
      <Table className="tabla tabla-rutinas">
        <TableHead>
          <TableRow>
            {!alumno && <TableCell>Nombre</TableCell>}
            <TableCell>Modelo</TableCell>
            <TableCell>Deporte / objetivo</TableCell>
            <TableCell>Desde</TableCell>
            <TableCell>Hasta</TableCell>
            <TableCell />
          </TableRow>
        </TableHead>
        <TableBody>
          {rutinas.map((rutina) => (
            <TableRow key={rutina.id} hover>
              {!alumno && <TableCell>{(rutina as RutinaSuelta).nombre ?? <Texto>Sin nombre</Texto>}</TableCell>}
              <TableCell className="sin-salto">{ETIQUETAS_TIPO_BLOQUE[rutina.tipo]}</TableCell>
              <TableCell>{rutina.objetivo ?? <Texto>—</Texto>}</TableCell>
              <TableCell className="sin-salto">{formatearFecha(rutina.desde)}</TableCell>
              <TableCell className="sin-salto">{formatearFecha(rutina.hasta)}</TableCell>
              <TableCell align="right">
                {/* En una fila que puede bajar de renglón: sin esto, la tabla se ensanchaba y los últimos botones
                    quedaban fuera de la sección. */}
                <Stack direction="row" sx={{ flexWrap: "wrap", justifyContent: "flex-end", gap: 0.5, "& > *": { whiteSpace: "nowrap" } }}>
                  <Button size="small" component={RouterLink} to={`/rutinas/editar/${rutina.id}`} state={origen}>
                    Abrir
                  </Button>
                  {/* La demo ve las planillas, pero no las descarga ni las manda (el servidor tampoco lo permite). */}
                  <Button size="small" data-no-en-demo href={rutinasApi.urlDescarga(rutina.id)}>
                    Descargar
                  </Button>
                  {alumno && (
                    <Button
                      size="small"
                      data-no-en-demo
                      href={linkRutinaWhatsApp(alumno)}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Descarga el PDF y abre el chat. Arrastrá el archivo al chat para enviarlo."
                      onClick={() => descargar(rutinasApi.urlDescarga(rutina.id))}
                    >
                      Enviar
                    </Button>
                  )}
                  {/* Las rutinas viejas usan una planilla que ya no se elige. La nueva queda, en principio, donde
                      está la base (el mismo alumno o "Rutinas sin alumno"); en el editor, "Guardar en" la lleva a otro. */}
                  {MODELOS_RUTINA.some((modelo) => modelo === rutina.tipo) && (
                    <Button
                      size="small"
                      component={RouterLink}
                      to={`/rutinas/${rutina.alumnoId ?? "sin-alumno"}/nueva?tipo=${rutina.tipo}&base=${rutina.id}`}
                      state={origen}
                    >
                      Usar como base
                    </Button>
                  )}
                  {/* Link para que el alumno la complete desde el celular (solo los modelos con vista por día). */}
                  {MODELOS_PARA_ALUMNO.includes(rutina.tipo) && (
                    <Button size="small" data-no-en-demo onClick={() => setCompartiendo(rutina.id)}>
                      Compartir
                    </Button>
                  )}
                  {onEliminar && (
                    <Button size="small" color="error" onClick={() => onEliminar(rutina)}>
                      Eliminar
                    </Button>
                  )}
                </Stack>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {compartiendo !== null && (
        <CompartirRutina
          rutinaId={compartiendo}
          linkAlumno={linkDe(compartiendo)}
          alumno={alumno}
          onCambio={(link) => setLinks((actuales) => ({ ...actuales, [compartiendo]: link }))}
          onCerrar={() => setCompartiendo(null)}
        />
      )}
    </TableContainer>
  );
}
