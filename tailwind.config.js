/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{html,ts}"],
  theme: {
    extend: {
      colors: {
        // Paleta de marca: escala derivada de los dos azules del brand kit
        // (400 = Light Blue #67BAF4, 800 = Bold Blue #1E466B, exactos —
        // el resto interpolado en el mismo tono para tintes/sombras
        // consistentes). "ink" = Jet Black #0D0D0D (superficies sólidas,
        // no texto de cuerpo). El fondo base del sitio es Soft White #FAFAFA.
        brand: {
          50: '#EEF6FE',
          100: '#DCEDFC',
          200: '#B4DBF9',
          300: '#8CC7F5',
          400: '#67BAF4',
          500: '#4CA0DE',
          600: '#3679AE',
          700: '#285A85',
          800: '#1E466B',
          900: '#16334D',
        },
        ink: '#0D0D0D',
        // Paleta del sitio (landing V4, registro y Account): solo azules y neutros fríos.
        // Los nombres vienen de la propuesta anterior y se conservan para no tocar cientos de
        // clases; lo que cambia es el valor. Guía rápida de qué es cada uno hoy:
        //   twilight = azul marino (texto y superficies oscuras)   star  = azul de acción
        //   azure    = azul claro de apoyo                          lime  = acento claro sobre oscuro
        //   cream    = fondo neutro de página                       sand  = tinte azul muy suave
        //   muted    = texto secundario                             line  = bordes
        cream: '#F4F6F9',
        sand: '#EEF6FE',
        lime: '#B4DBF9',
        azure: '#67BAF4',
        star: '#057BC1',
        twilight: '#12304A',
        muted: '#5B7083',
        line: '#E1EAF2',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Inter Tight"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
