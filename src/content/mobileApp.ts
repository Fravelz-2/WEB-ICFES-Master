/**
 * Contenido de la sección "App móvil" de la home (`#app`).
 *
 * Descargas:
 * - `playStoreUrl`: se rellena con el enlace de la ficha cuando la app se publique en Google Play.
 *   Mientras sea `undefined`, su botón se muestra como "Próximamente".
 * - `apkUrl`: APK servido por este mismo sitio (`public/downloads/`, firmado con la clave de
 *   depuración). Al compilar otra versión (`flutter build apk --release`), reemplaza el archivo y conserva el nombre.
 */
export const mobileApp: {
  name: string;
  title: string;
  description: string;
  features: ReadonlyArray<{ icon: string; title: string; text: string }>;
  screenshots: ReadonlyArray<{ src: string; alt: string }>;
  playStoreUrl?: string;
  apkUrl?: string;
  apkNote: string;
  iosNote: string;
} = {
  name: 'ICFES Master',
  title: 'Lleva tu preparación Saber 11° en el celular',
  description:
    'Explora lecciones de 6.º a 11.º en las cinco áreas del Saber 11°. Abre la guía por grado sin conexión y repasa a tu ritmo con ejemplos resueltos.',
  features: [
    {
      icon: 'map',
      title: 'Ruta de aprendizaje por áreas',
      text: 'Matemáticas, Lectura Crítica, Ciencias, Sociales e Inglés, paso a paso.',
    },
    {
      icon: 'clipboard-list',
      title: 'Práctica y simulacros tipo ICFES',
      text: 'Preguntas tipo ICFES y simulacros para medir tu avance.',
    },
    {
      icon: 'book-open',
      title: 'Lecciones con evaluaciones',
      text: 'Evaluaciones rápidas y exámenes de bloque al terminar cada tema.',
    },
    {
      icon: 'coins',
      title: 'Monedas, rachas y logros',
      text: 'Gana monedas, mantén tu racha y desbloquea logros mientras estudias.',
    },
    {
      icon: 'trophy',
      title: 'Clasificatoria semanal',
      text: 'Compite cada semana con tu cuenta.',
    },
    {
      icon: 'device-phone-mobile',
      title: 'Modo demo sin registro',
      text: 'Pruébala sin crear cuenta; el modo demo practica sin conexión.',
    },
  ],
  screenshots: [
    {
      src: '/app/01-ruta-aprendizaje-lectura-critica.webp',
      alt: 'Pantalla de la ruta de aprendizaje de Lectura Crítica en la app ICFES Master',
    },
    {
      src: '/app/02-ruta-aprendizaje-matematicas.webp',
      alt: 'Pantalla de la ruta de aprendizaje de Matemáticas en la app ICFES Master',
    },
    {
      src: '/app/03-logros-metas.webp',
      alt: 'Pantalla de logros y metas en la app ICFES Master',
    },
    {
      src: '/app/04-tienda.webp',
      alt: 'Pantalla de la tienda de la app ICFES Master',
    },
    {
      src: '/app/05-perfil-estadisticas.webp',
      alt: 'Pantalla de perfil y estadísticas en la app ICFES Master',
    },
    {
      src: '/app/06-configuracion-apariencia.webp',
      alt: 'Pantalla de configuración de apariencia en la app ICFES Master',
    },
  ],
  playStoreUrl: undefined,
  apkUrl: '/downloads/icfes-master.apk',
  apkNote:
    'Versión 1.0.1 para Android. Descarga el APK y permite la instalación desde esta fuente cuando Android te lo pida. Requiere Android 7.0 o superior.',
  iosNote: 'iOS próximamente.',
};
