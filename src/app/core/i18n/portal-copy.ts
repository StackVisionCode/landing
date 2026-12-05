import type { Lang } from './translation.model';
import { PLATFORM_BRAND } from '@core/config/site-config';

/**
 * Copy de la página del portal del cliente (/client-portal). Solo funciones que el portal tiene hoy
 * (CLIENTTAXPROFRONTEND): nada de cifras, reseñas ni tiendas de apps que no existen.
 */
const es = {
  metaTitle: `Portal y app para tus clientes - ${PLATFORM_BRAND}`,
  hero: {
    badge: 'Nuevo',
    tag: 'App para tus clientes en iPhone',
    lineA: 'Tus clientes, atendidos.',
    lineB: 'Desde su teléfono.',
    desc: 'Documentos, solicitudes, citas, mensajes y estados de cuenta en un portal con el logo de tu oficina, en la web y en la app de tus clientes.',
    cta: 'Ver la app',
    shotAlt: 'Inicio del portal del cliente',
  },
  features: {
    title: 'Lo que tus clientes pueden hacer',
    desc: 'Cada cosa que hoy te piden por teléfono o correo, resuelta por ellos mismos desde el portal.',
    items: [
      {
        key: 'documents',
        label: 'Documentos',
        title: 'Envían lo que falta sin que tengas que perseguirlos',
        desc: 'Ven la lista de lo que les pediste, suben cada archivo desde el móvil o la computadora y encuentran todo ordenado por año fiscal.',
        points: ['Lista de documentos pedidos con su estado', 'Foto con la cámara del teléfono', 'Carpetas por año fiscal'],
      },
      {
        key: 'requests',
        label: 'Solicitudes y formularios',
        title: 'Llenan tus cuestionarios en línea',
        desc: 'Les envías un formulario y lo completan desde el portal, a su ritmo. Las respuestas llegan directo a su expediente.',
        points: ['Formularios que tú publicas', 'Correcciones que les pides, en el mismo lugar', 'Respuestas en el expediente del cliente'],
      },
      {
        key: 'calendar',
        label: 'Citas y reuniones',
        title: 'Agendan sus citas y entran a la videollamada',
        desc: 'Eligen un horario libre según tu disponibilidad, reciben el recordatorio y se unen a la reunión con un clic, sin instalar nada.',
        points: ['Reserva de citas en tus horarios', 'Videollamadas dentro del portal', 'Cambiar o cancelar sin llamarte'],
      },
      {
        key: 'chat',
        label: 'Mensajes y llamadas',
        title: 'Hablan contigo en un solo hilo',
        desc: 'Chat con tu oficina, archivos adjuntos y llamadas desde el portal. Toda la conversación queda en un lugar, no repartida entre WhatsApp y el correo.',
        points: ['Chat en tiempo real con notas de voz', 'Llamadas de voz y video', 'Archivos dentro de la conversación'],
      },
      {
        key: 'financial',
        label: 'Estados de cuenta',
        title: 'Te envían sus estados de cuenta de forma segura',
        desc: 'Suben sus estados bancarios y ven en qué va la revisión de cada envío. Tú recibes los movimientos listos para analizar.',
        points: ['PDF, imagen, CSV o Excel', 'Estado de cada envío', 'Aviso cuando algo necesita atención'],
      },
    ],
  },
  app: {
    tag: 'App móvil',
    title: 'Una app para tus clientes, con todo su portal',
    desc: 'Cada sección del portal, en una app nativa para iPhone y en español. Baja para recorrerla.',
    points: [
      { icon: 'notifications-outline', title: 'Notificaciones', desc: 'Les avisa cuando pides un documento, respondes un mensaje o se acerca una cita.' },
      { icon: 'camera-outline', title: 'Cámara', desc: 'Fotografían el W-2 o la identificación y lo envían en el momento.' },
      { icon: 'finger-print-outline', title: 'Acceso seguro', desc: 'Entran con Face ID, con verificación en dos pasos y dispositivos de confianza.' },
    ],
    modules: [
      { key: 'inicio', label: 'Inicio', title: 'Lo pendiente, de un vistazo', desc: 'Cuántas solicitudes faltan, el siguiente paso y lo que viene esta semana.' },
      { key: 'solicitudes', label: 'Solicitudes', title: 'Envían lo que les pides', desc: 'Cada documento o formulario con su estado, y el motivo cuando algo no se aceptó.' },
      { key: 'documentos', label: 'Documentos', title: 'Sus archivos, por año fiscal', desc: 'Todo lo que comparten con tu oficina, ordenado en colecciones y carpetas.' },
      { key: 'chat', label: 'Mensajes', title: 'Hablan con su preparador', desc: 'Conversaciones con tu equipo, con avisos de mensajes nuevos.' },
      { key: 'calendario', label: 'Calendario', title: 'Sus citas y vencimientos', desc: 'Semana, mes o agenda, y un botón para reservar una cita.' },
      { key: 'reuniones', label: 'Reuniones', title: 'Videollamadas en un toque', desc: 'Entran a la reunión en vivo desde la app o con un código.' },
      { key: 'finanzas', label: 'Finanzas', title: 'Estados de cuenta seguros', desc: 'Eligen sus estados de cuenta y siguen el estado de cada envío.' },
      { key: 'historial', label: 'Millas', title: 'Millas para su deducción', desc: 'Registran sus recorridos con GPS y ven millas y deducción del mes.' },
    ],
  },
  brand: {
    tag: 'Tu marca',
    title: 'Con el logo y los colores de tu oficina',
    desc: `Tus clientes entran al portal de tu oficina: tu logo arriba de cada pantalla y tus colores en botones y menús.`,
  },
  security: {
    tag: 'Seguridad',
    title: 'Cada cliente ve solo lo suyo',
    desc: 'Verificación en dos pasos con app autenticadora, dispositivos de confianza y sesiones activas que el propio cliente puede cerrar.',
  },
  more: {
    title: 'Y además',
    items: [
      { icon: 'create-outline', title: 'Firmas electrónicas', desc: 'Firman desde el teléfono con el enlace que les envías, sin imprimir.' },
      { icon: 'notifications-outline', title: 'Centro de notificaciones', desc: 'Todo lo nuevo de tu oficina en un solo lugar.' },
      { icon: 'reader-outline', title: 'Notas compartidas', desc: 'Las notas que marcas como visibles para el cliente.' },
      { icon: 'help-buoy-outline', title: 'Soporte', desc: 'Piden ayuda sin salir del portal.' },
      { icon: 'call-outline', title: 'Historial de llamadas', desc: 'Las llamadas con tu oficina, y las grabaciones que decidas compartir.' },
      { icon: 'moon-outline', title: 'Modo oscuro', desc: 'Cómodo de leer de día y de noche.' },
    ],
  },
  shots: {
    browser: 'Portal del cliente en el navegador',
    phone: 'App del cliente en el móvil',
  },
};

export type PortalCopy = typeof es;

const en: PortalCopy = {
  metaTitle: `Portal and app for your clients - ${PLATFORM_BRAND}`,
  hero: {
    badge: 'New',
    tag: 'App for your clients on iPhone',
    lineA: 'Your clients, taken care of.',
    lineB: 'From their phone.',
    desc: 'Documents, requests, appointments, messages and bank statements in a portal with your office logo, on the web and in your clients’ app.',
    cta: 'See the app',
    shotAlt: 'Client portal home',
  },
  features: {
    title: 'What your clients can do',
    desc: 'Everything they ask you for by phone or email today, handled by themselves in the portal.',
    items: [
      {
        key: 'documents',
        label: 'Documents',
        title: 'They send what is missing without you chasing them',
        desc: 'They see the list of what you asked for, upload each file from their phone or computer and find everything organized by tax year.',
        points: ['List of requested documents with their status', 'Upload straight from the phone camera', 'Folders by tax year'],
      },
      {
        key: 'requests',
        label: 'Requests and forms',
        title: 'They fill in your questionnaires online',
        desc: 'You send a form and they complete it in the portal, at their own pace. The answers land straight in their client file.',
        points: ['Forms you publish', 'Changes you request, in the same place', 'Answers in the client file'],
      },
      {
        key: 'calendar',
        label: 'Appointments and meetings',
        title: 'They book appointments and join the video call',
        desc: 'They pick a free slot from your availability, get the reminder and join the meeting in one click, with nothing to install.',
        points: ['Booking within your hours', 'Video calls inside the portal', 'Reschedule or cancel without calling you'],
      },
      {
        key: 'chat',
        label: 'Messages and calls',
        title: 'They talk to you in one thread',
        desc: 'Chat with your office, attachments and calls from the portal. The whole conversation stays in one place instead of spread across texts and email.',
        points: ['Real-time chat with voice notes', 'Voice and video calls', 'Files inside the conversation'],
      },
      {
        key: 'financial',
        label: 'Bank statements',
        title: 'They send you their bank statements securely',
        desc: 'They upload their bank statements and see where each submission stands. You get the transactions ready to analyze.',
        points: ['PDF, image, CSV or Excel', 'Status of each submission', 'A heads-up when something needs attention'],
      },
    ],
  },
  app: {
    tag: 'Mobile app',
    title: 'An app for your clients, with their whole portal',
    desc: 'Every part of the portal in a native iPhone app. Scroll to walk through it.',
    points: [
      { icon: 'notifications-outline', title: 'Notifications', desc: 'It lets them know when you request a document, reply to a message or an appointment is coming up.' },
      { icon: 'camera-outline', title: 'Camera', desc: 'They snap the W-2 or ID and upload it on the spot.' },
      { icon: 'finger-print-outline', title: 'Secure access', desc: 'They sign in with Face ID, plus two-step verification and trusted devices.' },
    ],
    modules: [
      { key: 'inicio', label: 'Home', title: 'What is pending, at a glance', desc: 'How many requests are left, the next step and what is coming this week.' },
      { key: 'solicitudes', label: 'Requests', title: 'They send what you ask for', desc: 'Every document or form with its status, and the reason when something was not accepted.' },
      { key: 'documentos', label: 'Documents', title: 'Their files, by tax year', desc: 'Everything they share with your office, organized in collections and folders.' },
      { key: 'chat', label: 'Messages', title: 'They talk to their preparer', desc: 'Conversations with your team, with alerts for new messages.' },
      { key: 'calendario', label: 'Calendar', title: 'Their appointments and due dates', desc: 'Week, month or agenda, and a button to book an appointment.' },
      { key: 'reuniones', label: 'Meetings', title: 'Video calls in one tap', desc: 'They join the live meeting from the app or with a code.' },
      { key: 'finanzas', label: 'Finances', title: 'Bank statements, securely', desc: 'They pick their bank statements and follow the status of each submission.' },
      { key: 'historial', label: 'Mileage', title: 'Miles for their deduction', desc: 'They log trips with GPS and see the month’s miles and deduction.' },
    ],
  },
  brand: {
    tag: 'Your brand',
    title: 'With your office logo and colors',
    desc: `Your clients sign in to your office portal: your logo at the top of every screen and your colors on buttons and menus.`,
  },
  security: {
    tag: 'Security',
    title: 'Each client sees only their own',
    desc: 'Two-step verification with an authenticator app, trusted devices and active sessions the client can sign out of themselves.',
  },
  more: {
    title: 'And also',
    items: [
      { icon: 'create-outline', title: 'E-signatures', desc: 'They sign from their phone with the link you send, no printing.' },
      { icon: 'notifications-outline', title: 'Notification center', desc: 'Everything new from your office in one place.' },
      { icon: 'reader-outline', title: 'Shared notes', desc: 'The notes you mark as visible to the client.' },
      { icon: 'help-buoy-outline', title: 'Support', desc: 'They ask for help without leaving the portal.' },
      { icon: 'call-outline', title: 'Call history', desc: 'Calls with your office, plus the recordings you choose to share.' },
      { icon: 'moon-outline', title: 'Dark mode', desc: 'Easy to read day and night.' },
    ],
  },
  shots: {
    browser: 'Client portal in the browser',
    phone: 'Client app on the phone',
  },
};

export const PORTAL_COPY: Record<Lang, PortalCopy> = { es, en };
