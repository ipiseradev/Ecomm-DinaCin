// contacto.js: arma los enlaces de WhatsApp, Instagram y TikTok con los datos de config.js.
// Si falta un dato, devuelve null y el enlace no se muestra.

import { CONFIG } from './config.js';

export function enlaceWhatsApp(mensaje) {
  const numero = CONFIG.whatsapp.replace(/\D/g, ''); // deja solo los números
  return numero ? `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}` : null;
}

// Devuelve { nombre, enlace } de una cuenta. "inicio" es la dirección hasta el usuario.
function armarRed(cuenta, inicio) {
  const usuario = (cuenta ?? '').trim().replace(/^@/, '');
  return usuario
    ? { nombre: `@${usuario}`, enlace: inicio + encodeURIComponent(usuario) }
    : { nombre: '', enlace: null };
}

export const REDES = {
  instagram: armarRed(CONFIG.instagram, 'https://www.instagram.com/'),
  tiktok: armarRed(CONFIG.tiktok, 'https://www.tiktok.com/@'),
  'tiktok-respaldo': armarRed(CONFIG.tiktok_respaldo, 'https://www.tiktok.com/@'),
};
