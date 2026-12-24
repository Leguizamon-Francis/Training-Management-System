// Aplica el tema antes de dibujar la página, para que no parpadee (ver src/tema.ts): oscuro, salvo que en este
// navegador se haya elegido el claro. Es un archivo aparte porque la política de seguridad del servidor no permite
// scripts dentro del HTML.
(function () {
  var tema = "dark";
  try {
    var guardado = localStorage.getItem("tema");
    // Antes de Material UI se guardaba "claro" u "oscuro": se pasa a los nombres que usa MUI.
    if (guardado === "claro" || guardado === "light") tema = "light";
    localStorage.setItem("tema", tema);
  } catch (error) {
    // Sin acceso al almacenamiento queda el oscuro.
  }
  document.documentElement.dataset.tema = tema;
})();
