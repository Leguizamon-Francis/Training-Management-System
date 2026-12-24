import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import Button from "@mui/material/Button";
import Ventana from "./Ventana";

// Ventana de confirmación con el estilo de la app, en lugar del window.confirm del navegador.
// Uso:  const confirmar = useConfirmar();
//       if (!(await confirmar({ titulo: "¿Eliminar la rutina?", mensaje: "No se puede deshacer.", textoConfirmar: "Eliminar", peligro: true }))) return;
// Esc o tocar fuera de la ventana cancelan; el foco arranca en Cancelar.
interface OpcionesConfirmar {
  titulo: string;
  mensaje?: ReactNode;
  textoConfirmar?: string;
  textoCancelar?: string;
  peligro?: boolean; // botón rojo, para lo que no se puede deshacer
}

type Pedido = OpcionesConfirmar & { responder: (si: boolean) => void };

const ContextoConfirmar = createContext<((opciones: OpcionesConfirmar) => Promise<boolean>) | null>(null);

export function useConfirmar() {
  const confirmar = useContext(ContextoConfirmar);
  if (!confirmar) throw new Error("useConfirmar va dentro de ProveedorConfirmar");
  return confirmar;
}

export function ProveedorConfirmar({ children }: { children: ReactNode }) {
  const [pedido, setPedido] = useState<Pedido | null>(null);

  const confirmar = useCallback(
    (opciones: OpcionesConfirmar) =>
      new Promise<boolean>((resolver) => {
        setPedido({ ...opciones, responder: resolver });
      }),
    [],
  );

  function responder(si: boolean) {
    if (!pedido) return;
    pedido.responder(si);
    setPedido(null);
  }

  return (
    <ContextoConfirmar.Provider value={confirmar}>
      {children}
      {pedido && (
        <Ventana
          titulo={pedido.titulo}
          onCerrar={() => responder(false)}
          acciones={
            <>
              <Button variant="outlined" onClick={() => responder(false)} autoFocus>
                {pedido.textoCancelar ?? "Cancelar"}
              </Button>
              <Button variant="contained" color={pedido.peligro ? "error" : "primary"} onClick={() => responder(true)}>
                {pedido.textoConfirmar ?? "Aceptar"}
              </Button>
            </>
          }
        >
          {pedido.mensaje}
        </Ventana>
      )}
    </ContextoConfirmar.Provider>
  );
}
