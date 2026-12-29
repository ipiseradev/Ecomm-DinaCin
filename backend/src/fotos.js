// Las fotos de los productos: se revisan, se achican y se guardan en disco, fuera del repo.
const { randomUUID } = require('crypto');
const fs = require('fs/promises');
const path = require('path');
const sharp = require('sharp');

sharp.cache(false);      // el servidor es chico: no se guarda nada en memoria
sharp.concurrency(1);

// Por defecto, una carpeta al lado del proyecto
const CARPETA = path.resolve(process.env.FOTOS_DIR || path.join(__dirname, '../../../dinacin-fotos'));

const LADO_MAXIMO = 1000;            // píxeles
const PIXELES_MAXIMOS = 50_000_000;  // una foto de celular de 50 megapíxeles entra
const NOMBRE_VALIDO = /^\/fotos\/([0-9a-f-]{36}\.webp)$/;

// Se miran los primeros bytes: el nombre y el tipo que manda el navegador se pueden falsear
function esImagenAdmitida(datos) {
    const empiezaCon = (bytes, desde = 0) => datos.subarray(desde, desde + bytes.length).equals(Buffer.from(bytes));
    return empiezaCon([0xff, 0xd8, 0xff]) ||                                  // JPG
        empiezaCon([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) ||       // PNG
        (empiezaCon(Buffer.from('RIFF')) && empiezaCon(Buffer.from('WEBP'), 8));
}

// Devuelve la dirección de la foto, o null si el archivo no es una imagen que sirva.
// Al volver a codificar se pierden los datos ocultos (por ejemplo, el GPS del celular)
async function guardarFoto(datos) {
    if (!esImagenAdmitida(datos)) return null;

    let chica;
    try {
        chica = await sharp(datos, { limitInputPixels: PIXELES_MAXIMOS })
            .rotate() // endereza según cómo se sacó la foto
            .resize(LADO_MAXIMO, LADO_MAXIMO, { fit: 'inside', withoutEnlargement: true })
            .webp({ quality: 78 })
            .toBuffer();
    } catch {
        return null; // archivo roto o demasiado grande
    }

    const nombre = `${randomUUID()}.webp`;
    await fs.mkdir(CARPETA, { recursive: true });
    await fs.writeFile(path.join(CARPETA, nombre), chica, { flag: 'wx' });
    return `/fotos/${nombre}`;
}

// Si no se puede borrar, queda un archivo de más: no es motivo para que falle el pedido
async function borrarFoto(direccion) {
    const nombre = NOMBRE_VALIDO.exec(direccion ?? '')?.[1];
    if (!nombre) return;
    try {
        await fs.unlink(path.join(CARPETA, nombre));
    } catch (error) {
        if (error.code !== 'ENOENT') console.warn('No se pudo borrar la foto', nombre, error.message);
    }
}

module.exports = { CARPETA, guardarFoto, borrarFoto };
