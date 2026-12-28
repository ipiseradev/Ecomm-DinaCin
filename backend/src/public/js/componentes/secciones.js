// secciones.js: cambia entre las páginas del panel según la dirección (#productos o #pedidos).

export function iniciarSecciones(alEntrar = {}) {
  const enlaces = [...document.querySelectorAll('#lateral a.seccion')];
  const paginas = enlaces.map((enlace) => document.querySelector(enlace.hash));

  function mostrar() {
    const elegida = paginas.find((pagina) => `#${pagina.id}` === location.hash) ?? paginas[0];
    for (const pagina of paginas) pagina.hidden = pagina !== elegida;
    for (const enlace of enlaces) {
      if (enlace.hash === `#${elegida.id}`) enlace.setAttribute('aria-current', 'page');
      else enlace.removeAttribute('aria-current');
    }
    // El buscador de arriba es de productos.
    document.querySelector('.buscador').classList.toggle('no-se-usa', elegida.id !== 'productos');
    window.scrollTo(0, 0);
    alEntrar[elegida.id]?.();
  }

  window.addEventListener('hashchange', mostrar);
  mostrar();
}
