// config.js: los datos del negocio. Es el único archivo que hay que tocar para cambiarlos.
// Lo que quede vacío ('') no se muestra en la tienda.

export const CONFIG = {
  // Número completo, con 54 9 adelante y sin el 15. Ejemplo de formato: '54 9 11 0000 0000'
  
  whatsapp: '5491138452109',

  // Solo el nombre de usuario, sin la dirección completa. Ejemplo de formato: 'usuario'
  tiktok: 'dinascin1',
  tiktok_respaldo: 'dinacin.respaldo',
  instagram: 'dinas.cin',

  // Marcas para el filtro de la tienda. Tienen que estar escritas como en el nombre
  // de los productos; si ninguno la tiene, no aparece.
  marcas: ['Bioacua', 'City', 'Eloise', 'Mely', 'Olibolla', 'Pink 21', 'Tei', 'Tyl', 'Ushas', 'Yara'],

  // Qué productos mostrar en la portada, por número (id). Solo se usan los que tienen foto.
  // Lo que falte se completa solo.
  vidriera: {
    hero: 28,      // la foto grande de arriba
    editorial: 42, // la foto del banner del medio
    categorias: { Labios: 39, Ojos: 30, Piel: 31, Pelo: 16, 'Perfumes y cuerpo': 22, Accesorios: 43 },
    destacados: [75, 32, 66, 26],
  },
};
