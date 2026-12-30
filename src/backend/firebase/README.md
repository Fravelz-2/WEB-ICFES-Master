# Adaptador de Firebase

Implementa la parte de `supabase-js` que usan web y admin sobre Firebase (contrato: `firebase/CONTRATO.md`).
Autocontenido: copia la carpeta entera (salvo `firebase.test.ts`, que importa constantes de la web) e instala
`firebase`, `firebase-admin` y `jose`. Los SDK se cargan con la primera llamada, cada uno solo en su lado.

| Archivo             | Para qué                                                                                            |
| ------------------- | --------------------------------------------------------------------------------------------------- |
| `config.ts`         | `isFirebaseBackend()`, `getFirebasePublicConfig()`, `hasServerCredential()`, `emulatorsEnabled()`   |
| `client.ts`         | `createFirebaseBrowserClient()`, `createFirebaseServerClient(rol, jwt?)`                            |
| `token.ts`          | `verifyIdToken(jwt)`, `verifySessionCookie(cookie)`; valen en middleware (solo `jose`)              |
| `session.ts`        | `openSession(request)`, `closeSession(request)` para `/api/auth/session/`                           |
| `server.ts`         | `server-only`: `awardXp`, `awardCoins`, `spendCoins`, `getBearerUser`, `handleRpc`, `runAdminQuery` |
| `userFromClaims.ts` | Usuario con forma de Supabase; el rol está en `user.app_metadata.role` (custom claim)               |

- **Roles de servidor:** `service` (todo; null si no hay credencial), `grader` (lecciones publicadas con claves) y
  `public` (contenido publicado sin claves).
- **Consultas:** `select` (columnas, `alias:col`, `alias:col->>clave`, `count: 'exact'`, `head`), `insert`, `upsert`,
  `update`, `delete`, `eq neq in gt gte lt lte is(null) not(col,'is',null) order limit range single maybeSingle
abortSignal retry`. No hay `or()`, `ilike` ni tablas embebidas (`user_gamification(xp)`): pide la segunda tabla con
  `.in('user_id', ids)` y busca texto en memoria. Devuelve `{ data, error, count }`; `count` es el total antes de `range`.
- **Tablas:** las de `ADMIN_TABLES` y `referrals`. `exam_questions` es de solo lectura.
- **`learning_content` con `service`:** al leer une las claves; al crear, editar o borrar por `id` actualiza en una
  transacción `learning_content`, `learning_keys` y `learning_catalog`. Una pregunta que llega sin respuesta conserva
  la que tenía. El área debe ser una de las cinco de la base.
- **Admin en el navegador:** las reglas no le dejan leer las tablas de otros. Pasa un ejecutor que mande la consulta a
  una ruta propia; `QuerySpec` es JSON:

```ts
// Navegador: createFirebaseBrowserClient({ execute })
const execute: Execute = async (spec) =>
  (await fetch('/api/backend/query/', { method: 'POST', body: JSON.stringify(spec), headers })).json();
// Ruta: comprobar antes que getBearerUser(request)?.app_metadata.role === 'admin'
return Response.json(await runAdminQuery(spec));
```

- **Sesión:** `signIn*` y `signUp` esperan a que `/api/auth/session/` fije `__session` (cookie de sesión de Firebase de
  14 días, o el ID token de una hora si falta `FIREBASE_SERVICE_ACCOUNT`). `signInWithOAuth` abre una ventana: devuelve
  `url: null` y la sesión en `data.session`.
- **Datos:** una columna con listas dentro de listas se guarda como `{ __json: "<texto>" }`.
