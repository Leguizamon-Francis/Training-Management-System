// Links de YouTube que el profesor escribe en la columna "Video" de las rutinas.
// Acepta las formas comunes: youtube.com/watch?v=…, youtu.be/…, /shorts/…, /embed/…, /live/… (con o sin "https://",
// "www." o "m.") y el minuto de inicio (t=90, t=1m30s).

const ID = /^[\w-]{11}$/;

export interface VideoYoutube {
  id: string;
  inicio: number; // segundos
}

function segundos(texto: string | null) {
  if (!texto) return 0;
  if (/^\d+s?$/.test(texto)) return Number.parseInt(texto, 10);
  const partes = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(texto);
  if (!partes) return 0;
  const [, h = "0", m = "0", s = "0"] = partes;
  return Number(h) * 3600 + Number(m) * 60 + Number(s);
}

// Devuelve el video del link, o null si no es un link de YouTube que se pueda mostrar.
export function videoDeYoutube(link: string): VideoYoutube | null {
  const texto = link.trim();
  if (!texto) return null;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(texto) ? texto : `https://${texto}`);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase().replace(/^(www|m|music)\./, "");
  let id: string | undefined;
  if (host === "youtu.be") id = url.pathname.split("/")[1];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const [, tipo, valor] = url.pathname.split("/");
    id = tipo === "watch" ? (url.searchParams.get("v") ?? undefined) : ["shorts", "embed", "live", "v"].includes(tipo) ? valor : undefined;
  }
  if (!id || !ID.test(id)) return null;
  return { id, inicio: segundos(url.searchParams.get("t") ?? url.searchParams.get("start")) };
}

// Dirección del reproductor para mostrar adentro de la página. youtube-nocookie: no guarda cookies hasta que se
// reproduce. playsinline: en el iPhone se ve dentro de la ventana, no a pantalla completa obligada.
export function direccionReproductor({ id, inicio }: VideoYoutube) {
  const parametros = new URLSearchParams({ rel: "0", playsinline: "1", autoplay: "1" });
  if (inicio > 0) parametros.set("start", String(inicio));
  return `https://www.youtube-nocookie.com/embed/${id}?${parametros}`;
}
