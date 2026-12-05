# Friends — Frontend

Plan para React Native + Expo (Android). Interfaz en inglés, código en TypeScript (TS/TSX).

## Stack

Expo SDK estable compatible con Expo Go / development build; React Native; Expo Router; StyleSheet; React Context + hooks; fetch centralizado; expo-secure-store (JWT); expo-image-picker (fotos); expo-image (imágenes autenticadas); react-native-gesture-handler (swipe), react-native-reanimated compatible con SDK; Socket.IO client; Zod para formularios; pnpm. Instalar módulos nativos con `npx expo install`. No Redux ni UI kit inicialmente.

## Arquitectura

```mermaid
flowchart LR
 R[Expo Router · src/app] --> C[src/components]
 R --> H[src/hooks]
 H --> A[src/api + JWT] --> BE[REST]
 H --> S[Socket / Session] <--> WS[WebSocket]
 H --> ST[SecureStore]
```

Las pantallas viven directamente como archivos `.tsx` dentro de `src/app/` usando **Expo Router**. Cada grupo de navegación (`(auth)` y `(tabs)`) tiene su propio `_layout.tsx`, además del `_layout.tsx` raíz en `src/app/`. Todo código que no sea una ruta (componentes, llamadas a API, hooks, utilidades y estilos globales) vive fuera de `src/app/`, organizado dentro de `src/`. Solo `src/api/` adjunta el JWT y traduce errores; no hacer `fetch` directo en pantallas. No credenciales privadas en la app.

```text
frontend/
  src/
    app/
      _layout.tsx             Layout raíz (manejo de pantallas principales y grupos)
      index.tsx               Punto de entrada / redirección según sesión
      (auth)/
        _layout.tsx           Layout del flujo de autenticación
        loginScreen.tsx       Pantalla de inicio de sesión
        registerScreen.tsx    Pantalla de registro (pasos 1, 2 y 3 por estado)
      (tabs)/
        _layout.tsx           Layout de navegación por tabs inferiores
        exploreScreen.tsx
        requests.tsx
        chats/
          _layout.tsx         Stack interno de chats (lista <-> conversación)
          index.tsx           Pantalla lista de chats y amigos sin conversación (ChatsScreen)
          userChatScreen.tsx  Conversación individual con menú ⋮ (perfil, vaciar chat, eliminar amistad)
        profile.tsx
      users/
        [id].tsx
      chats/
        [id].tsx
      edit-profile.tsx
      settings.tsx
    components/               Componentes reutilizables de UI
    api/                      Cliente HTTP (JWT, manejo de errores) y endpoints por recurso
    hooks/                    Custom hooks (auth, datos, sockets, formularios, image picker)
    utils/                    Funciones auxiliares y lógica repetida (fechas, validaciones, iniciales)
    styles/                   Estilos globales, paleta de colores, tipografía y espaciado
  assets/
  app.json
  eas.json
  .env.example
  package.json
  AGENTS.md
  README.md
```

### Propósito de cada carpeta en `src/`

| Carpeta | Propósito |
|---|---|
| `src/app/` | Rutas y pantallas de Expo Router (`.tsx`). Incluye `_layout.tsx` raíz, `(auth)/` con su `_layout.tsx`, `(tabs)/` con su `_layout.tsx`, y pantallas sueltas o dinámicas (`users/[id].tsx`, `chats/[id].tsx`, `edit-profile.tsx`, `settings.tsx`). |
| `src/components/` | Componentes presentacionales y reutilizables de UI que reciben datos y callbacks por props. |
| `src/api/` | Cliente centralizado de red (adjunta JWT y normaliza errores) y funciones para llamadas a los endpoints del backend (`auth`, `users`, `friendships`, `chats`, `media`, `posts`). |
| `src/hooks/` | Custom hooks para encapsular estado, lógica de pantallas, suscripciones de socket, sesión y llamadas a `src/api/`. |
| `src/utils/` | Funciones puras, validaciones, formateo de fechas, iniciales y cualquier lógica auxiliar que se repita en varias partes de la app. |
| `src/styles/` | Estilos globales compartidos y tokens de diseño (colores, tipografía, radios, espaciado). |

## Pantallas y flujo

| Ruta | Función |
|---|---|
| login | Email/username + password; visibilidad de contraseña, errores de validación y enlace a registro |
| register/credentials | Username, email, password y confirmación de contraseña |
| register/about | First name, last name, birth date, bio y selección de 2–10 intereses |
| register/photo | Avatar con iniciales, cambio de color, cámara/galería y opción de omitir la foto y crear la cuenta |
| explore | Descubrir usuarios que no sean amigos ni tengan solicitudes pendientes; búsqueda, intereses comunes, tarjetas, Add friend y acceso al perfil |
| requests | Tabs Received/Sent; tarjetas con swipe izquierda/derecha y botones de rechazo/aceptación; cancelar solicitudes enviadas; match al aceptar |
| chats | Lista de conversaciones, búsqueda, último mensaje, fecha relativa y unread badges. Mantener el historial en modo solo lectura si se elimina la amistad |
| chats/[id] | Mensajes de texto e imágenes, timestamps, composer, selección de imágenes, retry, visor ampliado y modo solo lectura cuando los usuarios dejan de ser amigos |
| friends | Lista de amigos, búsqueda, acceso al chat y perfil, menú de opciones y Remove friend con confirmación |
| profile | Perfil propio, datos personales, avatar, muro con publicaciones de texto e imágenes, edición y acceso a settings |
| users/[id] | Perfil ajeno. Mostrar Add friend, Pending, Accept/Reject o Chat/Remove friend según el estado de la relación. Muro visible solo para amigos |
| edit-profile | Editar first name, last name, username, email, birth date, bio, intereses, avatar, contraseña y color |
| settings | Log out y eliminación de cuenta con confirmación y contraseña actual |

### Reglas de interacción y validación

- Username: 3–20 caracteres; letras minúsculas, números, puntos y guiones bajos. Debe ser único y normalizado a lowercase.
- Email: formato válido y normalizado a lowercase.
- Password: 8–20 caracteres; debe incluir mayúsculas, minúsculas, números y al menos uno de estos caracteres especiales: `. # $ *`.
- Name y lastName: 2–15 caracteres cada uno, únicamente letras. Normalizar con primera letra mayúscula y resto minúscula.
- Birth date: fecha válida y edad mínima de 18 años. Mostrar en formato MM/DD/YYYY y enviar al backend en formato YYYY-MM-DD.
- Bio: máximo 300 caracteres.
- Interests: mínimo 2 y máximo 10 intereses distintos.
- Avatar colors: purple, red, teal, blue, orange, slate y magenta.
- Images: aceptar JPEG, PNG y WebP, con tamaño máximo de 5 MiB.
- Wall posts: texto de 1–500 caracteres, una imagen como máximo o ambos. No permitir publicaciones vacías.
- Chat messages: texto de 1–500 caracteres o una imagen por mensaje. Sin captions para imágenes.
- El botón Post permanece deshabilitado cuando el contenido está vacío.
- Los botones de acciones destructivas deben mostrar confirmación.
- Los formularios deben mostrar errores por campo y estados de loading durante el envío.

### Estados de amistad

La interfaz debe representar los estados de la relación de forma consistente en Explore, Requests, Friends y perfiles:

| Estado | Acciones visibles |
|---|---|
| Sin relación | Add friend |
| Solicitud enviada | Pending / Cancel request |
| Solicitud recibida | Accept / Reject |
| Amigos (accepted) | Chat / Remove friend |
| Solicitud rechazada, cancelada o amistad eliminada | Add friend |

Solo el receptor puede aceptar o rechazar una solicitud. Solo el emisor puede cancelar una solicitud enviada. Cualquiera de los dos usuarios puede eliminar una amistad aceptada.

Al eliminar una amistad:
- El perfil deja de mostrar el muro del otro usuario y sus imágenes.
- El chat y su historial se conservan.
- El composer queda deshabilitado y no se pueden enviar nuevos mensajes.
- Si posteriormente vuelven a ser amigos, se reactiva el chat existente.

La interfaz de swipe y los botones deben ejecutar las mismas acciones y utilizar el mismo endpoint.

### Notificaciones y badges

- Requests: el badge de la navegación inferior muestra únicamente la cantidad de solicitudes recibidas pendientes. No incluir solicitudes enviadas.
- Chats: el badge inferior muestra la cantidad de conversaciones que tienen mensajes sin leer.
- Cada ChatRow muestra su propio unreadCount.
- Los mensajes propios no incrementan el contador de mensajes no leídos.
- Al abrir una conversación y visualizar los mensajes, actualizar el estado de lectura.
- Los contadores deben actualizarse después de las acciones REST y los eventos WebSocket.

### Registro y sesión

Registro guarda datos temporalmente en RegistrationContext (no disco, limpiar password al finalizar); al último paso registrar una sola vez, guardar token y luego subir/vincular foto opcional. Si foto falla, cuenta creada: mostrar aviso y reintentar desde perfil, no repetir registro.

AuthContext restaura token y valida `/auth/me` antes de mostrar tabs; proteger rutas privadas, reset de navegación al logout. SocialContext maneja conteos de solicitudes/no leídos e invalidaciones socket. Sin push. Refrescar al volver al foreground.

### Logout

Logout es una operación local del frontend, no requiere un endpoint REST específico.

Al confirmar:
1. Eliminar el JWT de SecureStore.
2. Desconectar Socket.IO.
3. Limpiar AuthContext, RegistrationContext y SocialContext.
4. Restablecer la navegación y regresar a Login.

Logout no elimina la cuenta, amistades, chats, mensajes ni archivos.

### Eliminación de cuenta

La eliminación de cuenta es una acción irreversible y requiere confirmación explícita y contraseña actual.

Mostrar un modal con:
- Título: Delete account?
- Advertencia: This action is irreversible.
- Campo Current password con opción de mostrar/ocultar.
- Botones Cancel y Delete account.

Al confirmar, llamar a `DELETE /users/me` con `currentPassword`. Si tiene éxito, limpiar sesión y desconectar Socket.IO. No eliminar la cuenta únicamente desde el frontend ni simular una eliminación local.

## Componentes reutilizables

| Componente | Props principales / uso |
|---|---|
| AppButton | label, variant, disabled, loading, onPress; primary/secondary/danger |
| FormInput | label, value, onChangeText, error, secure, helper; auth/edit |
| Screen | children, scroll; safe area, teclado, padding |
| ScreenHeader | title, subtitle, onBack, action |
| StepProgress | step, total=3 |
| Avatar | name, color, mediaId, size; fallback iniciales |
| AvatarColorPicker | selectedColor, colors, onChange |
| SearchInput | value, onChangeText, placeholder |
| InterestChip / InterestPicker | selected, common, onPress; registro y perfiles |
| PersonCard | user, commonInterests, action, onOpen; Explore |
| SwipeRequestCard | request, onAccept, onReject, onOpen; gesture + botones |
| SegmentedControl | options, value, onChange |
| FriendRow / ChatRow | peer, subtitle, unread, onPress, onAction |
| ProfileHeader | user, relationship, action |
| PhotoViewer | photo, onClose; visor de imágenes de publicaciones y mensajes |
| WallPost / WallComposer | post, onEdit, onDelete; text, media, onSubmit |
| MessageBubble | message, isMine, status, onRetry, onOpenImage |
| MessageComposer | text, onChange, onSend, onPickImage, disabled |
| ConfirmDialog | title, description, onConfirm, onCancel |
| EmptyState / ErrorState / LoadingState | texto, acción/retry |
| Badge / TabIcon | count, active |

Los componentes deben ser reutilizables, mantener una presentación consistente y recibir datos y callbacks mediante props. Las reglas de negocio y las llamadas API deben permanecer en hooks/services, no dentro de los componentes presentacionales.

## Diseño

Fondo #F6F5F1, texto #171719, acento #5738F5, lavanda #DDD6FA, superficie #FFFFFF, secundario #77767C; éxito #0E8B75, peligro #E34843.

Tipografía sans (sistema al inicio), títulos 26–30 bold, cuerpo 14–16, meta 12. Radio cards 18, inputs 14, spacing base 4/8/12/16/24.

Touch targets >=48dp, contraste y etiquetas accesibles; swipe siempre tiene alternativa por botón.

Cuatro tabs Explore / Requests / Chats / Profile (la gestión de amigos —buscar nuevos chats vacíos, ver perfil y cancelar amistad— vive integrada en Chats). Modo claro inicialmente. No implementar presencia online ni typing indicators en MVP; no mostrar estados online simulados. Los indicadores visuales de referencia que sugieran presencia deben omitirse hasta implementar esa funcionalidad en backend.

## Integración y orden

1. Crear Expo, navegación y theme, primitives; pantallas mock con datos demo.
2. Auth y registro; validación local/servidor, sesión SecureStore, cámara/galería y edición.
3. Explore/Requests/Friends y perfiles/mural; refresh tras mutations y eventos; estados loading, empty, error.
4. Chats: REST historial paginado, invertir orden para mostrar cronológico; Socket.IO auth; listeners una vez, cleanup; ack y dedupe; retry mismo UUID. Al reconectar/foreground recargar listado y páginas necesarias para recuperar faltantes; marcar lectura al mostrar mensajes.
5. Media: enviar el archivo por multipart a `POST /media` con `purpose=avatar`, `post` o `chat`. Para `chat`, incluir `chatId`. Usar el `mediaId` devuelto para adjuntar la imagen. Cargarla mediante `GET /media/:id` con el token Bearer en el encabezado `Authorization`. El backend gestiona Cloudinary. Limpiar la caché privada al cerrar sesión y gestionar el estado de subida y los reintentos. Unfriend bloquea el composer y conserva el historial.
6. Probar dos cuentas, teclado Android, swipe, rechazo, match, imágenes, publicaciones con texto e imagen, reinicio, reconexión y borrado. Generar APK.

## Setup previsto en VS Code

Node LTS, pnpm/npm, Git, VS Code (ESLint/Prettier), Expo Go en Android. Proyecto Expo en TypeScript (TS/TSX) con estructura bajo `src/`. `npm install` (o `pnpm install`) y `npx expo start` desde `frontend/`. Si una dependencia requiere código nativo no incluido en Expo Go, usar development build.

`.env`:

```env
EXPO_PUBLIC_API_URL=http://192.168.x.x:3000/api/v1
EXPO_PUBLIC_SOCKET_URL=http://192.168.x.x:3000
```

Usar la IP LAN del PC real, mismo Wi-Fi; firewall puerto 3000. No localhost en teléfono; tunnel de Expo no expone API. Para APK final usar URL pública HTTPS/WSS del backend, no dirección LAN.

Configurar `eas.json` perfil preview:

```json
{
  "build": {
    "preview": {
      "distribution": "internal",
      "android": {
        "buildType": "apk"
      }
    }
  }
}
```

Ejecutar:

```bash
npx eas-cli@latest build:configure
npx eas-cli@latest build -p android --profile preview
```

Instalar APK generado. [Referencia Expo](https://docs.expo.dev/build-reference/apk/).

Todo es plan, no se ha generado app ni APK.
