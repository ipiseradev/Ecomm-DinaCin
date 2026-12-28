// panel.js: el punto de entrada. Solo pone en marcha cada parte.

import { iniciarMenuLateral } from './componentes/menu-lateral.js';
import { iniciarSalir } from './componentes/salir.js';
import { iniciarProductos } from './paginas/productos.js';

iniciarMenuLateral();
iniciarSalir();
iniciarProductos();
