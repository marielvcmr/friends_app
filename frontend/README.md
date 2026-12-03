# Friends — Frontend

Plan para React Native + Expo (Android). Interfaz en inglés, código mayormente JS/JSX.

## Stack
Expo SDK estable compatible con Expo Go / development build; React Native; Expo Router; StyleSheet; React Context + hooks; fetch centralizado; expo-secure-store (JWT); expo-image-picker (fotos); expo-image (imágenes autenticadas); react-native-gesture-handler (swipe), react-native-reanimated compatible con SDK; Socket.IO client; Zod para formularios; pnpm. Instalar módulos nativos con `npx expo install`. No Redux ni UI kit inicialmente.

## Arquitectura
```mermaid
flowchart LR
 R[Expo Router] --> P[Pages] --> C[Components]
 P --> H[Hooks / AuthContext]
 H --> A[api client + JWT] --> BE[REST]
 H --> S[Socket service] <--> WS[WebSocket]
 H --> ST[SecureStore]
```
Rutas finas en app; pages coordinan estado y componentes; componentes presentacionales reciben props/callbacks. Solo api/client agrega JWT y traduce errores; socket service comparte sesión y se desconecta en logout/401. Hooks coordinan queries y eventos; no fetch directo en pantallas. No credenciales privadas en app.

```text
frontend/
  app/
    _layout.jsx
    index.jsx
    (auth)/
      _layout.jsx
      login.jsx
      register/credentials.jsx
      register/about.jsx
      register/photo.jsx
    (private)/
      _layout.jsx
      (tabs)/
        _layout.jsx
        explore.jsx
        requests.jsx
        chats.jsx
        friends.jsx
        profile.jsx
      users/[id].jsx
      chats/[id].jsx
      edit-profile.jsx
      settings.jsx
  src/
    pages/          LoginPage.jsx, RegisterCredentialsPage.jsx, RegisterAboutPage.jsx,
                    RegisterPhotoPage.jsx, ExplorePage.jsx, RequestsPage.jsx,
                    ChatsPage.jsx, ChatPage.jsx, FriendsPage.jsx, ProfilePage.jsx,
                    UserProfilePage.jsx, EditProfilePage.jsx, SettingsPage.jsx
    components/     (componentes listados abajo)
    api/            client.js, auth.api.js, users.api.js, friendships.api.js,
                    chats.api.js, media.api.js, posts.api.js
    services/       session.js, socket.js
    context/        AuthContext.jsx, RegistrationContext.jsx, SocialContext.jsx
    hooks/          useAuth.js, useExplore.js, useRequests.js, useFriends.js,
                    useChats.js, useMessages.js, useImagePicker.js, useProfile.js
    models/         dto.js (JSDoc typedefs), enums.js
    constants/      interests.js, limits.js, errorCodes.js, events.js
    utils/          dates.js, initials.js, validation.js
    theme/          colors.js, typography.js, spacing.js
    config/         env.js
  assets/
  app.json
  eas.json
  .env.example
  package.json
  README.md
```

## Pantallas y flujo
| Ruta | Función |
|---|---|
| login | email/username + password; visibilidad y errores; link registro |
| register/credentials | username, email, password y confirmación |
| register/about | nombre, apellido, nacimiento, bio, selección de 2–10 intereses |
| register/photo | avatar iniciales, cambiar color, cámara/galería, skip/create |
| explore | no amigos ni pendientes, búsqueda secundaria, chips, tarjetas, Add, perfil |
| requests | Received/Sent; swipe izquierda/right y botones; cancelar enviadas; match al aceptar |
| chats | conversaciones, búsqueda, fecha relativa, badges, historial solo lectura si unfriend |
| chats/[id] | mensajes texto/imagen, timestamps, composer, retry, vista imagen, solo lectura si no amigos |
| friends | lista, búsqueda, chat, perfil y menú remove con confirmación |
| profile | mis datos, fotos, mural propio CRUD con texto e imágenes, editar, settings |
| users/[id] | perfil ajeno, Add/Pending/Chat según relación; fotos/mural solo amigos |
| edit-profile | editar datos, avatar, contraseña/email con currentPassword |
| settings | cerrar sesión, eliminar cuenta con confirmación y password |

Registro guarda datos temporalmente en RegistrationContext (no disco, limpiar password al finalizar); al último paso registrar una sola vez, guardar token y luego subir/vincular foto opcional. Si foto falla, cuenta creada: mostrar aviso y reintentar desde perfil, no repetir registro. AuthContext restaura token y valida /auth/me antes de mostrar tabs; proteger rutas privadas, reset de navegación al logout. SocialContext maneja conteos de solicitudes/no leídos e invalidaciones socket. Sin push. Refrescar al volver al foreground.

## Pantallas y flujo
| Ruta | Función |
|---|---|
| login | email/username + password; visibilidad y errores; link registro |
| register/credentials | username, email, password y confirmación |
| register/about | nombre, apellido, nacimiento, bio, selección de 2–10 intereses |
| register/photo | avatar iniciales, cambiar color, cámara/galería, skip/create |
| explore | no amigos ni pendientes, búsqueda secundaria, chips, tarjetas, Add, perfil |
| requests | Received/Sent; swipe izquierda/right y botones; cancelar enviadas; match al aceptar |
| chats | conversaciones, búsqueda, fecha relativa, badges, historial solo lectura si unfriend |
| chats/[id] | mensajes texto/imagen, timestamps, composer, retry, vista imagen, solo lectura si no amigos |
| friends | lista, búsqueda, chat, perfil y menú remove con confirmación |
| profile | mis datos, fotos, mural propio CRUD con texto e imágenes, editar, settings |
| users/[id] | perfil ajeno, Add/Pending/Chat según relación; fotos/mural solo amigos |
| edit-profile | editar datos, avatar, contraseña/email con currentPassword |
| settings | cerrar sesión, eliminar cuenta con confirmación y password |

Registro guarda datos temporalmente en RegistrationContext (no disco, limpiar password al finalizar); al último paso registrar una sola vez, guardar token y luego subir/vincular foto opcional. Si foto falla, cuenta creada: mostrar aviso y reintentar desde perfil, no repetir registro. AuthContext restaura token y valida /auth/me antes de mostrar tabs; proteger rutas privadas, reset de navegación al logout. SocialContext maneja conteos de solicitudes/no leídos e invalidaciones socket. Sin push. Refrescar al volver al foreground.

## Diseño
Fondo #F6F5F1, texto #171719, acento #5738F5, lavanda #DDD6FA, superficie #FFFFFF, secundario #77767C; éxito #0E8B75, peligro #E34843. Tipografía sans (sistema al inicio), títulos 26–30 bold, cuerpo 14–16, meta 12. Radio cards 18, inputs 14, spacing base 4/8/12/16/24. Touch targets >=48dp, contraste y etiquetas accesibles; swipe siempre tiene alternativa por botón. Cinco tabs Explore / Requests / Chats / Friends / Profile. Modo claro inicialmente; no indicador online falso (los puntos de referencia visual se omiten). 

## Integración y orden
1. Crear Expo, navegación y theme, primitives; pantallas mock con datos demo.
2. Auth y registro; validación local/servidor, sesión SecureStore, cámara/galería y edición.
3. Explore/Requests/Friends y perfiles/mural; refresh tras mutations y eventos; estados loading, empty, error.
4. Chats: REST historial paginado, invertir orden para mostrar cronológico; Socket.IO auth; listeners una vez, cleanup; ack y dedupe; retry mismo UUID. Al reconectar/foreground recargar listado y páginas necesarias para recuperar faltantes; marcar lectura al mostrar mensajes.
5. Media: picker con permisos, multipart, enviar mediaId; cargar imágenes con Authorization, limpiar caché privada al logout, no persistir token en URL; estado de subida y retry. Unfriend bloquea composer sin borrar historial.
6. Probar dos cuentas, teclado Android, swipe, rechazo, match, imágenes, reinicio, reconexión y borrado. Generar APK.

## Setup previsto en VS Code
Node LTS, pnpm, Git, VS Code (ESLint/Prettier), Expo Go en Android. Crear proyecto Expo al aprobar plan, con SDK compatible; usar JS/JSX aunque plantilla incluya TS. `pnpm install` y `npx expo start` desde frontend. Si dependencia requiere código nativo no incluido en Expo Go, usar development build.

`.env`: `EXPO_PUBLIC_API_URL=http://192.168.x.x:3000/api/v1`, `EXPO_PUBLIC_SOCKET_URL=http://192.168.x.x:3000` (IP LAN del PC real, mismo Wi-Fi; firewall puerto 3000). No localhost en teléfono; tunnel de Expo no expone API. Para APK final usar URL pública HTTPS/WSS del backend, no dirección LAN. Configurar `eas.json` perfil preview `{ "build": { "preview": { "distribution": "internal", "android": { "buildType": "apk" } } } }`; `npx eas-cli@latest build:configure` y `npx eas-cli@latest build -p android --profile preview`. Instalar APK generado. [Referencia Expo](https://docs.expo.dev/build-reference/apk/). Todo es plan, no se ha generado app ni APK.
