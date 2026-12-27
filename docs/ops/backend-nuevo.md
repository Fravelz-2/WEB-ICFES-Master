# Backend caído o nuevo proyecto Supabase

El proyecto Supabase anterior ya no existe: su dominio no resuelve. Web y app siguen funcionando sin backend.

## Qué funciona sin backend

- **Web**: landing, contenido público, cursos de muestra y la app completa en **modo demo** ("Probar demo" o "Usar en el navegador"). El progreso se guarda en el navegador. Al iniciar sesión, el formulario avisa que las cuentas no están disponibles y ofrece "Seguir sin cuenta (modo demo)".
- **App Flutter**: modo demo con progreso local. Si hay red pero el servidor no responde, la franja dice "Servidor no disponible" (no "Sin conexión"), y los errores de carga lo explican igual.
- No funcionan: login/registro, clasificatoria, perfil público, sincronización entre dispositivos y lo que necesite `SUPABASE_SERVICE_ROLE_KEY` (exámenes por bloque firmados, preguntas del banco en servidor).

## Para montar un backend nuevo

1. Crear un proyecto Supabase y aplicar `supabase/migrations/` en orden (`supabase db push` o el editor SQL).
2. Cargar el banco de preguntas y datos semilla con los scripts de `scripts/` (ver `docs/es/setup/scripts.md`).
3. Authentication → URL Configuration: Site URL y Redirect URLs como en `.env.example`. Activar Google si se usa.
4. Variables en Vercel (web): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, y opcionales (`KV_*`, `BLOCK_EXAM_SESSION_SECRET`, `EXAM_TIMER_SECRET`).
5. App Flutter: `SUPABASE_URL` y `SUPABASE_ANON_KEY` en su `.env` (solo clave `anon` o `sb_publishable_`), y `CHAT_API_BASE_URL` apuntando a la web.
6. Rotar antes cualquier clave antigua de OpenAI, R2 o Turso que haya estado en `.env` local; no reutilizarlas.
