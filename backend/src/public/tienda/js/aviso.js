// aviso.js: el cartel que confirma que algo se agregó al carrito.
// Es un popover: así queda por encima también de la ventana de un producto.

const cartel = document.getElementById('aviso');
let espera;

export function avisar(texto) {
  if (!cartel.showPopover) return; // navegadores viejos: queda el cambio de texto del botón
  cartel.textContent = texto;
  if (cartel.matches(':popover-open')) cartel.hidePopover(); // vuelve arriba de todo
  cartel.showPopover();
  clearTimeout(espera);
  espera = setTimeout(() => cartel.hidePopover(), 2500);
}
