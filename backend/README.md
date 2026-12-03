# Friends — Backend

Plan técnico para API REST y chat en vivo. Diseño DB: [DESIGN.md](docs/DESIGN.md).

## Stack
Node.js LTS >=22, Express 5, MongoDB Atlas + Mongoose, JWT + bcrypt (costo 12), Zod, Socket.IO, Multer (multipart con límites), cliente S3 compatible, pnpm. JavaScript ES modules. Un proceso HTTP con Express y Socket.IO; sin microservicios.

## Arquitectura
```mermaid
flowchart LR
 R[Routes] --> MW[Middlewares] --> C[Controllers] --> S[Services] --> M[Models] --> DB[(MongoDB)]
 W[Socket handlers] --> S
 S --> CL[clients/storage] --> ST[Private object storage]
```
Routes declaran endpoints; middlewares autentican, validan y manejan errores; controllers traducen HTTP; services contienen reglas y transacciones; models definen persistencia; sockets traducen eventos al mismo service. No duplicar lógica entre REST y sockets.

```text
backend/
  docs/DESIGN.md
  src/
    app.js
    server.js
    config/       env.js, database.js
    routes/       index.js, auth.routes.js, users.routes.js, friendships.routes.js,
                  chats.routes.js, media.routes.js, posts.routes.js
    middlewares/  auth.js, validate.js, upload.js, errorHandler.js
    schemas/      auth.schema.js, user.schema.js, friendship.schema.js,
              chat.schema.js, message.schema.js, media.schema.js,
              post.schema.js
    controllers/  auth.controller.js, users.controller.js, friendships.controller.js,
                  chats.controller.js, media.controller.js, posts.controller.js
    services/     auth.service.js, users.service.js, friendships.service.js,
                  chats.service.js, media.service.js, posts.service.js
    models/       user.model.js, friendship.model.js, chat.model.js,
                  message.model.js, media.model.js, post.model.js
    sockets/      index.js, auth.js, chat.handlers.js, notifier.js
    clients/      storage.js
    constants/    errorCodes.js, httpStatus.js, interests.js, limits.js, events.js
    utils/        pairKey.js, serializers.js, pagination.js, dates.js
  scripts/        seed-demo.js, demo-data.json, cleanup-media.js
  tests/          auth.test.js, friendships.test.js, chats.test.js, users.test.js
  .env.example
  package.json
  pnpm-lock.yaml
  README.md
```

## Contrato REST
Base `/api/v1`. JSON salvo subida de imágenes y lectura de archivo. JWT Bearer (7 días, propuesta); cada petición verifica que el usuario existe. Solo register/login son públicos. Todas las listas salvo historial usan `{data,page,limit,total}`, 20 por defecto, máximo 50. Errores `{error:{code,message,details?}}`; Zod devuelve detalles por campo. Códigos: VALIDATION_ERROR/400, BAD_REQUEST/400, UNAUTHORIZED/401, FORBIDDEN/403, NOT_FOUND/404, CONFLICT/409, PAYLOAD_TOO_LARGE/413, INTERNAL_ERROR/500. IDs ObjectId como strings; timestamps UTC ISO. No exponer email ajeno, hash, claves de almacenamiento. Respuestas de entidad `{user}`, `{friendship}`, `{chat}`, `{post}`, `{media}`; creaciones 201, lecturas/ediciones 200, borrados 204 salvo que se indique.

### Reglas de validación

Las validaciones se aplican en backend mediante Zod y deben coincidir con `docs/DESIGN.md`.

- Username: 3–20 caracteres, letras minúsculas, números, puntos y guiones bajos. Regex: `^[a-z0-9._]{3,20}$`. Normalizar a lowercase y exigir unicidad.
- Password: 8–20 caracteres; debe incluir mayúscula, minúscula, número y al menos uno de estos caracteres especiales: `. # $ *`.
- Birth date: fecha válida, edad mínima de 18 años tanto en registro como en edición.
- Name y lastName: 2–15 caracteres cada uno.
- Bio: máximo 300 caracteres.
- Interests: entre 2 y 10 intereses distintos del catálogo permitido.
- Avatar color: enum definido en `docs/DESIGN.md`.
- Profile photos: máximo 6 fotos adicionales, sin contar el avatar.
- Posts: texto de 1–500 caracteres cuando exista; máximo una imagen. Se requiere texto, imagen o ambos.
- Chat messages: texto de 1–500 caracteres o una imagen por mensaje, sin captions.

| Método y ruta | Entrada y comportamiento |
|---|---|
| POST /auth/register | username,email,password,name,lastName,birthDate,bio?,interests,avatarColor; devuelve `{token,user}`; foto se sube después del alta |
| POST /auth/login | login (email o username), password; `{token,user}` |
| GET /auth/me | perfil privado |
| PATCH /users/me | campos editables, password opcional con currentPassword para email/password |
| DELETE /users/me | currentPassword; borrar cuenta según DESIGN; revocar acceso inmediatamente |
| PUT /users/me/avatar | `{mediaId}` de tipo avatar propio; sustituye anterior |
| DELETE /users/me/avatar | vuelve a iniciales |
| POST /users/me/photos | `{mediaId}` de tipo profile propio, máximo 6 |
| DELETE /users/me/photos/:mediaId | retirar foto propia |
| POST /friendships | `{recipientId}`; crea pendiente o reenvía si permitido; no autoaceptar solicitudes cruzadas |
| GET /users | Explore: q?, interests? (CSV), page,limit; excluir usuario actual, amigos y solicitudes pendientes; ordenar por intereses comunes y _id de desempate. Cada usuario incluye commonInterests |
| GET /users/:id | Perfil filtrado por relación, relationshipStatus y commonInterests. Incluye fotos adicionales si es el propietario o un amigo. Mural por ruta aparte |
| GET /friendships?status=received\|sent\|accepted | Lista paginada con peer, friendship status y commonInterests. Recibidas primero las más antiguas |
| PATCH /friendships/:id | `{action:'accept'\|'reject'\|'cancel'\|'remove'}`; verifica actor y transición; devuelve `{friendship,chat?}` |
| GET /chats | chats propios ordenados por último mensaje; contraparte, lastMessage, unreadCount, canSend |
| GET /chats/:id/messages | `before?` cursor opaco, `limit`; `{data,nextCursor}` orden descendente por fecha/id; incluye solo participantes |
| PATCH /chats/:id/read | `{messageId}` último mensaje visible; avance monotónico |
| POST /media | multipart `file`, `purpose=avatar\|profile\|chat\|post`; para chat exige chatId y amistad activa; `{media}` |
| GET /media/:id | verifica ACL y sirve bytes (Bearer); no URL pública permanente |
| GET /users/:id/posts | dueño o amigo; paginado descendente |
| POST /posts | `{text?,mediaId?}`; autor de sesión; requiere al menos uno |
| PATCH /posts/:id | `{text?,mediaId?}` solo autor |
| DELETE /posts/:id | solo autor |

DTO común de perfil: `_id,username,name,lastName,age,bio,interests,avatarMediaId,avatarColor`.

DTO de detalle: agrega `photoIds` cuando el usuario consultado es el propietario o un amigo, `relationshipStatus` y `commonInterests`.

`commonInterests` es un array calculado de intereses compartidos; no se almacena en MongoDB. El frontend utiliza su longitud para mostrar el número de intereses comunes y sus elementos para destacar los chips correspondientes.

DTO privado: agrega `email,birthDate`. La edad se calcula a partir de birthDate. La fecha de nacimiento exacta no se expone a otros usuarios.

Mensaje: `_id,chatId,senderId,clientMessageId,type,text,mediaId,createdAt`.

Friendship: `_id,requesterId,recipientId,status,updatedAt`.

Chat: `_id,peer,lastMessage,unreadCount,canSend`.

Post: `_id,authorId,text,mediaId,createdAt,updatedAt`.

En listas de amistad incluir `peer` y sus intereses comunes calculados. `recipientId`, `commonInterests` y `canSend` son datos calculados, no persistidos en MongoDB.

## Amistades y match
Una fila/documento por par ordenado. Solo receptor acepta/rechaza, emisor cancela, cualquiera elimina amistad aceptada. Rechazada/cancelada/removida permite nueva solicitud explícita (sin crear duplicado); solicitud inversa pendiente devuelve CONFLICT y el cliente muestra Requests. Transiciones condicionales y creación idempotente de chat al aceptar en transacción. Al remover se conserva chat solo lectura; no se muestran fotos adicionales ni mural. No permitir mensajes de desconocidos. La interfaz de swipe y los botones llaman exactamente al mismo endpoint.

## Chat WebSocket
Socket.IO en el mismo servidor, `transports: ['websocket']` en ambos extremos; handshake `auth:{token}`. Asociar socket a `user:<id>` al autenticar; nunca aceptar userId de cliente como identidad. Verificar expiración y existencia también durante sesión, cerrar sockets de cuenta eliminada. Emitir a salas personales de ambos participantes.

| Evento | Dirección | Payload / resultado |
|---|---|---|
| message:send | cliente → servidor | `{chatId,clientMessageId,type:'text'\|'image',text?,mediaId?}`; ack `{ok:true,message}` o `{ok:false,error}` |
| message:new | servidor → ambos | mensaje persistido |
| friendship:updated | servidor → ambos | `{friendship,chat?}` con DTO apropiado |
| chat:read | servidor → ambos | `{chatId,userId,messageId}` |
| chat:updated | servidor → ambos | `{chatId}` para refrescar listado |

`sendMessage`: validar payload, identidad, pertenencia y amistad activa; comprobar adjunto propio y del mismo chat; persistir mensaje y actualizar chat en transacción; emitir solo después de commit y responder ack. UUID clientMessageId por envío, índice único por chat/emisor/id; reintento devuelve mensaje existente sin duplicarlo (rechazar reutilización con contenido diferente). Serializar transición de amistad y envío escribiendo el chat en ambas transacciones para evitar carrera. No usar base64 en socket. Subir imagen por REST, luego enviar su mediaId. En reconexión consultar historial/lista; Socket.IO no garantiza entrega offline por sí solo. Cliente deduplica por _id/clientMessageId y conserva pendientes durante reconexión en memoria. No requiere presencia/typing en MVP.

## Seguridad y archivos
Validar extensión real por firma, JPEG/PNG/WebP, máximo 5 MiB, nombres aleatorios; storage privado, servir mediante API autorizada. Avatar visible a usuarios autenticados; galería solo amigos/dueño; adjunto de chat solo participantes incluso tras unfriend; imágenes de publicaciones solo amigos/dueño. Media inicialmente staged, pasa a attached al vincular; borrar huérfanos staged tras 24h y objetos marcados deleting con script reintentable. No registrar tokens ni passwords. Rate limit login/registro/subidas/envíos. CORS limitado para clientes web; HTTPS/WSS desplegado. Mongoose projections y DTO explícitos. No confiar en edad, permisos o IDs calculados por cliente. Rechazar acceso y nuevas operaciones sobre cuentas con deletingAt distinto de null.

## Orden de implementación
1. Config, conexión Mongo, errores, Zod, modelos/índices y seed de 6 usuarios ficticios.
2. Auth y CRUD de usuario; probar duplicados, contraseñas, token y privacidad.
3. Media y perfiles; probar límites, ACL y archivos huérfanos.
4. Explore, amistades, transacciones y mural; probar acciones de ambos usuarios, duplicados, carreras y acceso tras unfriend.
5. Chats, historial, lectura, WebSocket y adjuntos; dos clientes, ack, reintento, reconexión y persistencia tras reinicio.
6. Eliminación de cuenta, limpieza, despliegue y pruebas integradas.

## Ejecución prevista (cuando exista código)
`pnpm install`, copiar `.env.example` a `.env`, `pnpm seed:demo`, `pnpm dev`, `pnpm test`.
Variables: PORT=3000, MONGODB_URI, JWT_SECRET, JWT_EXPIRES_IN=7d, STORAGE_ENDPOINT, STORAGE_REGION, STORAGE_BUCKET, STORAGE_ACCESS_KEY, STORAGE_SECRET_KEY, CORS_ORIGINS, DEMO_USER_PASSWORD. No subir `.env`. Atlas replica set para transacciones. API local en `http://localhost:3000/api/v1`, escuchar `0.0.0.0` para teléfono en LAN. Scripts y carpetas son objetivos del plan, no código existente.
