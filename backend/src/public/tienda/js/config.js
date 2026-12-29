// config.js: los datos del negocio. Es el único archivo que hay que tocar para cambiarlos.
// Lo que quede vacío ('') no se muestra en la tienda.

export const CONFIG = {
  // Número completo, con 54 9 adelante y sin el 15. Ejemplo de formato: '54 9 11 0000 0000'
  
  whatsapp: '5491138452109',

  // Solo el nombre de usuario, sin la dirección completa. Ejemplo de formato: 'usuario'
  tiktok: 'dinascin1',
  tiktok_respaldo: 'dinacin.respaldo',
  instagram: 'dinas.cin',

  // Marcas que se muestran en la portada. Tienen que estar escritas como en el nombre
  // de los productos; si ninguno la tiene, no aparece.
  marcas: ['Bioacua', 'City', 'Eloise', 'Mely', 'Olibolla', 'Pink 21', 'Tei', 'Tyl', 'Ushas', 'Yara'],

  // Qué productos mostrar en la portada, por número (id). Solo se usan los que tienen foto.
  // Lo que falte se completa solo.
  vidriera: {
    banners: [[22, 39, 32], [11, 5, 37], [31, 36, 35]],
    accesos: [22, 43, 5, 19],
    categorias: { Labios: 11, Ojos: 30, Piel: 31, Pelo: 12, 'Perfumes y cuerpo': 9, Accesorios: 19 },
    destacados: [75, 8, 9, 35],
  },
};
