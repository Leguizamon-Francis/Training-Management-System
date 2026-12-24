import { useState, type FormEvent } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { pruebasApi, type DatosPrueba, type Prueba } from "../api/pruebas";
import AccionesFormulario from "../componentes/AccionesFormulario";
import Cargando from "../componentes/Cargando";
import Insignia from "../componentes/Insignia";
import Tarjeta from "../componentes/Tarjeta";
import Volver from "../componentes/Volver";
import { useCarga } from "../hooks/useCarga";
import { useEnvio } from "../hooks/useEnvio";
import { ETIQUETAS_CATEGORIA } from "../utils/evaluaciones";
import { useConfirmar } from "../componentes/Confirmar";

const PRUEBA_VACIA: DatosPrueba = { nombre: "", categoria: "", unidad: "", porLado: false, activa: true };

interface PropsFormulario {
  inicial: DatosPrueba;
  textoBoton: string;
  onGuardar: (datos: DatosPrueba) => Promise<void>;
  onCancelar?: () => void;
}

// Nombre, categoría, unidad y "unilateral" de un test. Se usa para agregar uno nuevo y para editarlo en su fila.
function FormularioPrueba({ inicial, textoBoton, onGuardar, onCancelar }: PropsFormulario) {
  const [datos, setDatos] = useState(inicial);
  const { guardando, error, erroresDe, enviar } = useEnvio();


  function guardar(evento: FormEvent<HTMLFormElement>) {
    return enviar(evento, async () => {
      await onGuardar(datos);
      setDatos(PRUEBA_VACIA);
    });
  }

  return (
    <Stack component="form" spacing={2} onSubmit={guardar} noValidate>
      {error && <Alert severity="error">{error}</Alert>}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "2fr 1.2fr 0.8fr" }, gap: 2 }}>
        <TextField
          label="Nombre"
          required
          value={datos.nombre}
          onChange={(e) => setDatos({ ...datos, nombre: e.target.value })}
          placeholder="Ej.: Sprint 10 m"
          {...erroresDe("nombre")}
        />
        <TextField
          select
          label="Categoría"
          required
          value={datos.categoria}
          onChange={(e) => setDatos({ ...datos, categoria: e.target.value as DatosPrueba["categoria"] })}
          {...erroresDe("categoria")}
        >
          {Object.entries(ETIQUETAS_CATEGORIA).map(([valor, etiqueta]) => (
            <MenuItem key={valor} value={valor}>
              {etiqueta}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          label="Unidad"
          required
          value={datos.unidad}
          onChange={(e) => setDatos({ ...datos, unidad: e.target.value })}
          placeholder="Ej.: s"
          {...erroresDe("unidad")}
        />
      </Box>
      {/* La casilla a la izquierda y los botones a la derecha; si no entran, los botones bajan (a la derecha). */}
      <Stack direction="row" sx={{ flexWrap: "wrap", alignItems: "center", justifyContent: "flex-end", gap: 1 }}>
        <FormControlLabel
          control={<Checkbox checked={datos.porLado} onChange={(e) => setDatos({ ...datos, porLado: e.target.checked })} />}
          label="Es unilateral (un resultado por lado)"
          sx={{ mr: "auto" }}
        />
        <AccionesFormulario>
          {onCancelar && (
            <Button variant="outlined" onClick={onCancelar}>
              Cancelar
            </Button>
          )}
          <Button type="submit" variant="contained" disabled={guardando}>
            {guardando ? "Guardando…" : textoBoton}
          </Button>
        </AccionesFormulario>
      </Stack>
    </Stack>
  );
}

export default function Pruebas() {
  const confirmar = useConfirmar();
  const [incluirInactivas, setIncluirInactivas] = useState(false);
  const { datos: pruebas, error, setError, recargar } = useCarga(() => pruebasApi.listar(incluirInactivas), [incluirInactivas]);
  const [editandoId, setEditandoId] = useState<number | null>(null);

  async function crear(datos: DatosPrueba) {
    await pruebasApi.crear(datos);
    await recargar();
  }

  async function actualizar(id: number, datos: DatosPrueba) {
    await pruebasApi.actualizar(id, datos);
    setEditandoId(null);
    await recargar();
  }

  // "Desactivar": deja de ofrecerse al cargar evaluaciones; "Restaurar" la vuelve a activar.
  async function alternarActiva(prueba: Prueba) {
    if (
      prueba.activa &&
      !(await confirmar({ titulo: `¿Desactivar "${prueba.nombre}"?`, mensaje: "Se puede restaurar más adelante.", textoConfirmar: "Desactivar" }))
    ) {
      return;
    }
    try {
      await pruebasApi.actualizar(prueba.id, { ...prueba, activa: !prueba.activa });
      await recargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo actualizar");
    }
  }

  // "Eliminar": permanente. Los resultados que ya se cargaron con esa prueba se conservan.
  async function eliminar(prueba: Prueba) {
    const si = await confirmar({
      titulo: `¿Eliminar "${prueba.nombre}" para siempre?`,
      mensaje: "Deja de aparecer acá y no se puede deshacer. Los resultados que ya se cargaron se conservan en las evaluaciones de cada alumno.",
      textoConfirmar: "Eliminar",
      peligro: true,
    });
    if (!si) return;
    try {
      await pruebasApi.eliminar(prueba.id);
      await recargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar");
    }
  }

  return (
    <section>
      <Volver a="/evaluaciones">Evaluaciones</Volver>
      <Typography variant="h1" sx={{ mb: 2 }}>
        Configuración de evaluaciones
      </Typography>

      <Tarjeta titulo="Nueva prueba">
        <FormularioPrueba inicial={PRUEBA_VACIA} textoBoton="Agregar" onGuardar={crear} />
      </Tarjeta>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <FormControlLabel
        control={<Checkbox checked={incluirInactivas} onChange={(e) => setIncluirInactivas(e.target.checked)} />}
        label="Mostrar también las desactivadas"
        sx={{ mb: 1 }}
      />

      {pruebas === null ? (
        !error && <Cargando />
      ) : (
        <TableContainer>
          <Table className="tabla">
            <TableHead>
              <TableRow>
                <TableCell>Nombre</TableCell>
                <TableCell>Categoría</TableCell>
                <TableCell>Unidad</TableCell>
                <TableCell>Por lado</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {pruebas.map((prueba) =>
                editandoId === prueba.id ? (
                  <TableRow key={prueba.id}>
                    <TableCell colSpan={6}>
                      <FormularioPrueba
                        inicial={prueba}
                        textoBoton="Guardar"
                        onGuardar={(datos) => actualizar(prueba.id, datos)}
                        onCancelar={() => setEditandoId(null)}
                      />
                    </TableCell>
                  </TableRow>
                ) : (
                  <TableRow key={prueba.id} hover>
                    <TableCell>{prueba.nombre}</TableCell>
                    <TableCell>{ETIQUETAS_CATEGORIA[prueba.categoria]}</TableCell>
                    <TableCell>{prueba.unidad}</TableCell>
                    <TableCell>{prueba.porLado ? "Sí" : "No"}</TableCell>
                    <TableCell>
                      <Insignia tono={prueba.activa ? "ok" : "neutro"}>{prueba.activa ? "Activa" : "Desactivada"}</Insignia>
                    </TableCell>
                    <TableCell align="right">
                      <Stack direction="row" sx={{ flexWrap: "wrap", justifyContent: "flex-end", gap: 0.5 }}>
                        <Button size="small" onClick={() => setEditandoId(prueba.id)}>
                          Editar
                        </Button>
                        <Button size="small" onClick={() => alternarActiva(prueba)}>
                          {prueba.activa ? "Desactivar" : "Restaurar"}
                        </Button>
                        <Button size="small" color="error" onClick={() => eliminar(prueba)}>
                          Eliminar
                        </Button>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ),
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </section>
  );
}
