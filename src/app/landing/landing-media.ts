/**
 * Fotos y videos del landing. Los videos van vacíos hasta tener el archivo real: basta con poner
 * aquí la ruta (p. ej. `video/hero.mp4`, dentro de `public/`) para que se activen.
 *
 * - `heroVideo`: video de fondo del hero (sin sonido, en bucle). Vacío → se ve `heroPoster`.
 * - `productVideo`: recorrido del producto. Vacío → la sección se ve con su portada, pero el botón
 *   de reproducir queda deshabilitado hasta que exista el archivo.
 */
export const LANDING_MEDIA = {
  heroVideo: '',
  heroPoster: 'img/features.jpg',
  productVideo: 'video/taxoffix-tour.mp4',
  productVideoPoster: 'img/v4-video-poster.jpg',
  dayPhoto: 'img/v4-desk.jpg',
  clientsPhoto: 'img/v4-client.jpg',
  ctaPhoto: 'img/v4-office.jpg',
  iphoneFrame: 'img/v4-iphone-frame.png',
  appIcon: 'img/v4-app-icon.png',
} as const;
