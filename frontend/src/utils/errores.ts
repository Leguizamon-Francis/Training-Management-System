// Mensajes de error de un campo, listos para un TextField de MUI: el borde en rojo y el texto debajo del campo.
// Uso: <TextField {...mostrarErrores(errores.nombre)} /> (errores = los "campos" que devuelve la API con un 400).
export function mostrarErrores(mensajes: string[] | undefined) {
  return mensajes?.length ? { error: true, helperText: mensajes.join(" ") } : {};
}
