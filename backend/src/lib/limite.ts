// Cuenta cuántas veces pasó algo por clave (normalmente la IP) dentro de una ventana de tiempo, para poner límites:
// intentos de contraseña, visitas a la demo, pedidos al link de una rutina. La ventana empieza con el primer evento.
// Se guarda en memoria (se reinicia al reiniciar el servidor): alcanza para un solo servidor.
export class Contador {
  private readonly registros = new Map<string, { cantidad: number; desde: number }>();

  constructor(private readonly ventanaMs: number) {
    // Cada tanto se borran las ventanas vencidas, para que la memoria no crezca con IPs que no vuelven.
    setInterval(() => {
      for (const clave of this.registros.keys()) this.vigente(clave);
    }, 5 * 60_000).unref(); // unref: no impide que un script o una prueba termine
  }

  private vigente(clave: string) {
    const registro = this.registros.get(clave);
    if (registro && Date.now() - registro.desde >= this.ventanaMs) {
      this.registros.delete(clave);
      return undefined;
    }
    return registro;
  }

  // Suma uno y devuelve cuántos van en la ventana.
  sumar(clave: string) {
    const registro = this.vigente(clave);
    if (registro) return ++registro.cantidad;
    this.registros.set(clave, { cantidad: 1, desde: Date.now() });
    return 1;
  }

  cantidad(clave: string) {
    return this.vigente(clave)?.cantidad ?? 0;
  }

  // Minutos que faltan para que termine la ventana (0 si no hay ninguna abierta).
  minutosRestantes(clave: string) {
    const registro = this.vigente(clave);
    return registro ? Math.ceil((registro.desde + this.ventanaMs - Date.now()) / 60_000) : 0;
  }

  borrar(clave: string) {
    this.registros.delete(clave);
  }
}
