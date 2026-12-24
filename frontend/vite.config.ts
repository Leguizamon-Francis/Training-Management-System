import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    // El archivo principal (React, el enrutador y la base de Material UI, que usan todas las pantallas) ronda los
    // 500 KB (160 KB comprimido). Las pantallas y lo pesado (pdf.js, calendario) se descargan aparte, al abrirlas
    // (ver App.tsx). Separar las librerías en otro archivo lo empeora: arrastra componentes que hoy van con cada pantalla.
    chunkSizeWarningLimit: 600,
  },
  server: {
    // En desarrollo, las llamadas a /api se reenvían al backend.
    // Así front y back comparten origen: la cookie de sesión funciona sin configurar CORS.
    proxy: {
      "/api": "http://127.0.0.1:3000",
    },
  },
});
