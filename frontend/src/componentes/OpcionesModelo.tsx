import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import Typography from "@mui/material/Typography";
import { rutinasApi, type ModeloRutina } from "../api/rutinas";
import { useCarga } from "../hooks/useCarga";
import { ETIQUETAS_TIPO_BLOQUE } from "../utils/rutinas";
import Cargando from "./Cargando";

// Tarjetas para elegir el modelo de una rutina nueva. Cada gimnasio ve solo los modelos que tiene cargados.
export default function OpcionesModelo({ onElegir }: { onElegir: (tipo: ModeloRutina) => void }) {
  const { datos: modelos, error } = useCarga(() => rutinasApi.modelos(), []);

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!modelos) return <Cargando />;
  if (modelos.length === 0) {
    return <Typography sx={{ color: "text.secondary", mb: 2 }}>Este gimnasio todavía no tiene modelos de rutina cargados.</Typography>;
  }

  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(15rem, 100%), 1fr))", gap: 1.5, mb: 2 }}>
      {modelos.map((tipo) => (
        <Card
          key={tipo}
          sx={{ boxShadow: "none", transition: "border-color 0.15s, box-shadow 0.15s", "&:hover": { borderColor: "primary.main", boxShadow: "var(--sombra-alta)" } }}
        >
          <CardActionArea onClick={() => onElegir(tipo)} sx={{ p: 2.5, "&:hover": { color: "primary.main" } }}>
            {ETIQUETAS_TIPO_BLOQUE[tipo]}
          </CardActionArea>
        </Card>
      ))}
    </Box>
  );
}
