import { useEffect, useRef, useState } from "react";
import { direccionReproductor, videoDeYoutube } from "../utils/youtube";

// Botón "Ver video" de un ejercicio en la rutina del alumno. Abre una ventana con el video de YouTube adentro de la
// página: el alumno lo mira las veces que quiera y al cerrarla sigue en la rutina, en el mismo lugar.
// Si el link no es de YouTube no hay botón: se avisa, para que se lo pida al profesor.
export default function VideoEjercicio({ link, ejercicio }: { link: string; ejercicio: string }) {
  const [abierto, setAbierto] = useState(false);
  const dialogo = useRef<HTMLDialogElement>(null);
  const video = videoDeYoutube(link);

  useEffect(() => {
    if (abierto && !dialogo.current?.open) dialogo.current?.showModal();
  }, [abierto]);

  if (!link.trim()) return null;
  if (!video) return <p className="texto-suave video-invalido">El link del video no es de YouTube: pedile a tu profesor que lo revise.</p>;

  const titulo = ejercicio.trim() || "Video del ejercicio";
  function cerrar() {
    dialogo.current?.close();
    setAbierto(false); // al sacar el reproductor, el video se detiene
  }

  return (
    <>
      <button type="button" className="boton-secundario boton-video" onClick={() => setAbierto(true)}>
        <svg viewBox="0 0 24 24" aria-hidden="true" className="icono-video">
          <path d="M8 5.5v13l11-6.5z" fill="currentColor" />
        </svg>
        Ver video
      </button>
      {abierto && (
        <dialog
          ref={dialogo}
          className="dialogo-confirmar dialogo-video"
          aria-label={titulo}
          onCancel={(evento) => {
            evento.preventDefault();
            cerrar();
          }}
          onClick={(evento) => {
            if (evento.target === dialogo.current) cerrar();
          }}
        >
          <div className="dialogo-video-titulo">
            <h2>{titulo}</h2>
            <button type="button" className="boton-secundario" onClick={cerrar} autoFocus>
              Cerrar ✕
            </button>
          </div>
          <div className="marco-video">
            <iframe
              src={direccionReproductor(video)}
              title={titulo}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              // YouTube no reproduce si no sabe desde qué sitio se lo muestra (la página no manda esa información).
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        </dialog>
      )}
    </>
  );
}
