// panel.js: el punto de entrada. Solo pone en marcha cada parte.

import { iniciarMenuLateral } from './componentes/menu-lateral.js';
import { iniciarSalir } from './componentes/salir.js';
import { iniciarProductos } from './paginas/productos.js';
import { iniciarPedidos } from './paginas/pedidos.js';
import { iniciarSecciones } from './componentes/secciones.js';

iniciarMenuLateral();
iniciarSalir();
iniciarProductos();
const pedidos = iniciarPedidos();
iniciarSecciones({ pedidos: pedidos.mostrar });
