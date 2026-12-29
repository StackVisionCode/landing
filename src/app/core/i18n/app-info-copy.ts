import type { Lang } from './translation.model';
import { PLATFORM_BRAND } from '@core/config/site-config';

/**
 * Copy de /support, /app-privacy y /your-data, las páginas para clientes que piden App Store y Google Play.
 * La privacidad describe lo que hace la app hoy (TaxPro-Milage): si la app cambia qué datos usa, se cambia aquí.
 */
interface InfoItem {
  title: string;
  text: string;
  /** Página del sitio donde se hace lo que cuenta el texto. */
  link?: { path: string; label: string };
}
export interface AppInfoCopy {
  title: string;
  intro: string;
  updated?: string;
  items: InfoItem[];
}

const es = {
  contactTitle: 'Contacto',
  emailSupport: 'Soporte',
  emailGeneral: 'Información general',
  emailSales: 'Ventas',
  phone: 'Teléfono',
  fax: 'Fax',
  address: 'Dirección',
  contactNote: 'Para dudas sobre tus impuestos, documentos o citas, habla con tu oficina desde Mensajes en la app.',
  switchLang: 'English',
  support: {
    title: 'Ayuda con la app',
    intro: `Respuestas rápidas sobre la app de ${PLATFORM_BRAND} para clientes, en iPhone y Android.`,
    items: [
      {
        title: '¿Cómo consigo una cuenta?',
        text: `Tu oficina de impuestos te invita. Si no te ha llegado la invitación, pídesela a tu oficina: la app no crea cuentas nuevas.`,
      },
      {
        title: 'Olvidé mi contraseña',
        text: 'Abre el portal web de tu oficina y usa «¿Olvidaste tu contraseña?». Si no recibes el correo, pide a tu oficina que confirme qué dirección tienes registrada.',
      },
      {
        title: 'Mi recorrido no registra todas las millas',
        text: 'Permite la ubicación precisa y mantenla encendida durante el viaje. En Android, quita también el ahorro de batería para la app. No cierres la app en iPhone mientras dura el recorrido.',
      },
      {
        title: '¿Qué pasa si me detengo durante un recorrido?',
        text: 'Si eliges un tiempo de parada en tu perfil, la app te pregunta si ya llegaste. Si vuelves a arrancar, el recorrido continúa. Si no, se cierra solo.',
      },
      {
        title: 'No tengo señal. ¿Pierdo el recorrido?',
        text: 'No. Se guarda en tu teléfono y se envía cuando vuelve la conexión. No desinstales la app si tienes recorridos pendientes.',
      },
      {
        title: 'No me escuchan o no me ven en una llamada',
        text: 'Revisa en los ajustes del teléfono que la app tenga permiso de micrófono y de cámara, y vuelve a llamar.',
      },
      {
        title: '¿Cómo elimino mi cuenta o mis datos?',
        text: 'Pídeselo a tu oficina, que es quien administra tu expediente. La ley puede obligar a tu oficina a conservar algunos documentos de impuestos.',
        link: { path: '/your-data', label: 'Pedir mis datos o borrarlos' },
      },
    ],
  },
  privacy: {
    title: 'Privacidad de la app',
    updated: 'Actualizado el 8 de diciembre de 2026',
    intro: `Qué datos usa la app de ${PLATFORM_BRAND} para clientes en iPhone y Android, y para qué. Complementa nuestra Política de Privacidad general.`,
    items: [
      {
        title: 'Ubicación',
        text: 'Durante un recorrido que tú inicias, la app registra tu ubicación precisa, también con la pantalla apagada o la app en segundo plano, para medir las millas y dibujar la ruta. La ruta se guarda en tu cuenta y tu oficina puede verla. Al pausar o terminar, deja de registrarla.\n\nSi «Detectar conducción» está activado, la app revisa tu ubicación mientras la usas para proponerte iniciar un recorrido. Esas posiciones no se guardan. Puedes desactivarlo en tu perfil.',
      },
      {
        title: 'Micrófono y cámara',
        text: 'El micrófono se usa en llamadas, reuniones y notas de voz. La cámara se usa en videollamadas y para fotografiar documentos, tu vehículo o tu foto de perfil. Las llamadas y reuniones pueden grabarse. Si hay una grabación, queda guardada en el servicio.',
      },
      {
        title: 'Fotos y archivos',
        text: 'La app solo envía las fotos y los archivos que tú eliges.',
      },
      {
        title: 'Datos de tu cuenta y tu expediente',
        text: 'Nombre, correo, teléfono, vehículos, recorridos, mensajes, citas, formularios y documentos que compartes con tu oficina.',
      },
      {
        title: 'Huella y reconocimiento facial',
        text: 'Los comprueba tu teléfono. La app nunca recibe tu huella ni tu rostro.',
      },
      {
        title: 'Notificaciones',
        text: 'Para avisarte de llamadas y mensajes guardamos un identificador de tu teléfono. Los avisos se entregan a través de Apple o Google.',
      },
      {
        title: 'Con quién se comparten',
        text: 'Con tu oficina de impuestos y con los proveedores que hacen funcionar el servicio. Para mostrar mapas y direcciones, Apple (en iPhone) o Mapbox (en Android) recibe las ubicaciones que se muestran. No vendemos tus datos, no mostramos publicidad y no te seguimos en otras apps o sitios.',
      },
      {
        title: 'Cuánto tiempo se guardan y cómo eliminarlos',
        text: 'Se conservan mientras tu oficina use el servicio y durante el tiempo que exija la ley. Para ver, corregir o eliminar tus datos, pídeselo a tu oficina.',
        link: { path: '/your-data', label: 'Pedir mis datos o borrarlos' },
      },
      {
        title: 'Tus permisos',
        text: 'Puedes quitar cualquier permiso en los ajustes de tu teléfono. El resto de la app seguirá funcionando.',
      },
    ],
  },
  data: {
    title: 'Tus datos en tu oficina de impuestos',
    intro: `Tu oficina de impuestos guarda tu expediente en ${PLATFORM_BRAND}. Pídele una copia de tus datos, que los corrija o que los borre. No necesitas tener cuenta.`,
    items: [
      {
        title: 'Si tienes cuenta',
        text: 'Entra al portal de tu oficina, abre tu perfil y elige «Tus datos». Te pediremos otra vez tu contraseña.',
      },
      {
        title: 'Si no tienes cuenta',
        text: 'Escribe el correo que le diste a tu oficina. Te enviaremos un código de 6 dígitos para confirmar que eres tú.',
      },
      {
        title: 'Qué pasa después',
        text: 'Tu oficina recibe la solicitud y tiene una fecha límite para contestarte. Te escribimos cuando la recibe y cuando la contesta.',
      },
      {
        title: 'Qué se borra',
        text: 'Tu perfil, tus mensajes, tus recorridos, tus formularios, tus archivos y tu cuenta del portal.',
      },
      {
        title: 'Qué puede conservar tu oficina',
        text: 'La ley puede obligar a tu oficina a conservar por unos años las declaraciones que preparó y los documentos que firmaste. Durante ese tiempo quedan apartados del trabajo diario.',
      },
    ],
  },
  office: {
    title: 'Empieza con tu oficina',
    label: 'Dirección web de tu oficina',
    hint: 'Está en los correos que te envía tu oficina.',
    placeholder: 'tuoficina',
    action: 'Continuar',
    invalid: 'Escribe la dirección de tu oficina, por ejemplo tuoficina',
  },
  dataLink: 'Tus datos',
  supportLink: 'Ayuda',
  privacyLink: 'Privacidad de la app',
  policyLink: 'Política de Privacidad general',
};

export type AppInfoPages = Omit<typeof es, 'support' | 'privacy' | 'data'> & {
  support: AppInfoCopy;
  privacy: AppInfoCopy;
  data: AppInfoCopy;
};

const en: AppInfoPages = {
  contactTitle: 'Contact us',
  emailSupport: 'Support',
  emailGeneral: 'General information',
  emailSales: 'Sales',
  phone: 'Phone',
  fax: 'Fax',
  address: 'Address',
  contactNote: 'For questions about your taxes, documents or appointments, message your office from Messages in the app.',
  switchLang: 'Español',
  support: {
    title: 'App support',
    intro: `Quick answers about the ${PLATFORM_BRAND} client app for iPhone and Android.`,
    items: [
      {
        title: 'How do I get an account?',
        text: 'Your tax office invites you. If you have not received the invitation, ask your office for it. The app does not create new accounts.',
      },
      {
        title: 'I forgot my password',
        text: 'Open your office’s web portal and use “Forgot password”. If the email does not arrive, ask your office to confirm which address they have on file.',
      },
      {
        title: 'My trip is missing miles',
        text: 'Allow precise location and keep it on during the trip. On Android, also turn off battery saving for the app. On iPhone, do not force-quit the app while a trip is running.',
      },
      {
        title: 'What happens if I stop during a trip?',
        text: 'If you set a stop time in your profile, the app asks whether you have arrived. If you start driving again, the trip continues. If not, it closes on its own.',
      },
      {
        title: 'I have no signal. Will I lose my trip?',
        text: 'No. It is saved on your phone and sent when you are back online. Do not uninstall the app while trips are pending.',
      },
      {
        title: 'People can’t hear or see me on a call',
        text: 'Check in your phone’s settings that the app can use the microphone and camera, then call again.',
      },
      {
        title: 'How do I delete my account or data?',
        text: 'Ask your office, which manages your file. The law may require your office to keep some tax records.',
        link: { path: '/your-data', label: 'Get or delete my data' },
      },
    ],
  },
  privacy: {
    title: 'App privacy',
    updated: 'Last updated December 8, 2026',
    intro: `What data the ${PLATFORM_BRAND} client app for iPhone and Android uses, and why. It supplements our general Privacy Policy.`,
    items: [
      {
        title: 'Location',
        text: 'During a trip that you start, the app records your precise location, including while the screen is off or the app is in the background, to measure miles and draw the route. The route is saved to your account and your office can see it. Recording stops when you pause or end the trip.\n\nIf “Detect driving” is on, the app checks your location while you use it to suggest starting a trip. Those positions are not saved. You can turn this off in your profile.',
      },
      {
        title: 'Microphone and camera',
        text: 'The microphone is used for calls, meetings and voice notes. The camera is used for video calls and to photograph documents, your vehicle or your profile picture. Calls and meetings may be recorded. If there is a recording, it is stored in the service.',
      },
      { title: 'Photos and files', text: 'The app only sends the photos and files you choose.' },
      {
        title: 'Your account and file',
        text: 'Name, email, phone, vehicles, trips, messages, appointments, forms and the documents you share with your office.',
      },
      {
        title: 'Fingerprint and face recognition',
        text: 'Your phone does the check. The app never receives your fingerprint or face data.',
      },
      {
        title: 'Notifications',
        text: 'To alert you to calls and messages we store an identifier for your phone. Alerts are delivered through Apple or Google.',
      },
      {
        title: 'Who data is shared with',
        text: 'Your tax office and the providers that run the service. To show maps and addresses, Apple (on iPhone) or Mapbox (on Android) receives the locations being displayed. We do not sell your data, show ads, or track you across other apps or websites.',
      },
      {
        title: 'How long data is kept and how to delete it',
        text: 'It is kept while your office uses the service and for as long as the law requires. To see, correct or delete your data, ask your office.',
        link: { path: '/your-data', label: 'Get or delete my data' },
      },
      {
        title: 'Your permissions',
        text: 'You can remove any permission in your phone’s settings. The rest of the app will keep working.',
      },
    ],
  },
  data: {
    title: 'Your data at your tax office',
    intro: `Your tax office keeps your file in ${PLATFORM_BRAND}. Ask it for a copy of your data, a correction or deletion. You don’t need an account.`,
    items: [
      {
        title: 'If you have an account',
        text: 'Sign in to your office’s portal, open your profile and choose “Your data”. We will ask for your password again.',
      },
      {
        title: 'If you don’t have an account',
        text: 'Enter the email you gave your office. We will send you a 6-digit code to confirm it’s you.',
      },
      {
        title: 'What happens next',
        text: 'Your office receives the request and has a deadline to answer you. We email you when it arrives and when it is answered.',
      },
      {
        title: 'What gets deleted',
        text: 'Your profile, messages, trips, forms, files and portal account.',
      },
      {
        title: 'What your office may keep',
        text: 'The law may require your office to keep the returns it prepared and the documents you signed for some years. During that time they are set apart from daily work.',
      },
    ],
  },
  office: {
    title: 'Start with your office',
    label: 'Your office’s web address',
    hint: 'It’s in the emails your office sends you.',
    placeholder: 'youroffice',
    action: 'Continue',
    invalid: 'Enter your office’s address, for example youroffice',
  },
  dataLink: 'Your data',
  supportLink: 'Support',
  privacyLink: 'App privacy',
  policyLink: 'General Privacy Policy',
};

export const APP_INFO_COPY: Record<Lang, AppInfoPages> = { es, en };
