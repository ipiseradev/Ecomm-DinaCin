// config.js: los datos del negocio. Es el único archivo que hay que tocar para cambiarlos.
// Lo que quede vacío ('') no se muestra en la tienda.

export const CONFIG = {
  // Número completo, con 54 9 adelante y sin el 15. Ejemplo de formato: '54 9 11 0000 0000'
  
  whatsapp: '5491138452109',

  // Solo el nombre de usuario, sin la dirección completa. Ejemplo de formato: 'usuario'
  tiktok: 'dinascin1',
  tiktok_respaldo: '',
  instagram: 'dinas.cin',

  // Marcas para el filtro de la tienda. Tienen que estar escritas como en el nombre
  // de los productos; si ninguno la tiene, no aparece.
  marcas: ['Bioacua', 'City', 'Eloise', 'Mely', 'Olibolla', 'Pink 21', 'Tei', 'Tyl', 'Ushas', 'Yara'],

  // Qué productos mostrar en la portada, por número (id). Solo se usan los que tienen foto.
  // Lo que falte se completa solo.
  // La foto grande de arriba (producto 28) es fija: está en img/hero-*.webp.
  vidriera: {
    bloques: { maquillaje: 39, Piel: 72, Accesorios: 53 }, // los tres rubros grandes
    circulos: { Labios: 32, Ojos: 75, Piel: 72, Pelo: 58, 'Perfumes y cuerpo': 60 },
    maquillaje: [32, 5, 6, 45], // primeros de la fila "Maquillaje"; se completa con los más nuevos
  },
};
