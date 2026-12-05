/**
 * Fotos y videos del landing. Los videos van vacíos hasta tener el archivo real: basta con poner
 * aquí la ruta (p. ej. `video/hero.mp4`, dentro de `public/`) para que se activen.
 *
 * - `heroVideo`: video de fondo del hero (sin sonido, en bucle). Vacío → se ve `heroPoster`.
 * - `productVideo`: recorrido del producto, uno por idioma, con versión horizontal (escritorio) y
 *   vertical (celular); la sección elige el que toca según el idioma y el ancho de la pantalla.
 */
export const LANDING_MEDIA = {
  heroVideo: 'video/hero.mp4',
  heroPoster: 'img/hero-poster.jpg',
  /** Recorrido del producto por idioma: versión horizontal (escritorio) y vertical (celular). */
  productVideo: {
    es: { web: 'video/taxoffix-tour-es.mp4', webPoster: 'img/tour-poster-es.jpg', mobile: 'video/taxoffix-tour-movil-es.mp4', mobilePoster: 'img/tour-poster-movil-es.jpg' },
    en: { web: 'video/taxoffix-tour-en.mp4', webPoster: 'img/tour-poster-en.jpg', mobile: 'video/taxoffix-tour-movil-en.mp4', mobilePoster: 'img/tour-poster-movil-en.jpg' },
  },
  dayPhoto: 'img/v4-desk.jpg',
  clientsPhoto: 'img/v4-client.jpg',
  ctaPhoto: 'img/v4-office.jpg',
  iphoneFrame: 'img/v4-iphone-frame.png',
  appIcon: 'img/v4-app-icon.png',
} as const;
