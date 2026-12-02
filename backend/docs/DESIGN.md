# Friends — Diseño de la base de datos

MongoDB Atlas + Mongoose. Seis colecciones; referencias ObjectId, timestamps `createdAt/updatedAt` UTC en todas. No almacenar edad, conteo de amigos ni intereses comunes: se calculan. No almacenar arrays de mensajes en chats.

![Diagrama](../../design/database.svg)

## users
| Campo | Tipo / reglas |
|---|---|
| _id | ObjectId |
| username | string único, minúsculas, 3–20, `[a-z0-9._]` |
| email | string único, normalizado lowercase |
| passwordHash | string, bcrypt, select false; password entrada 8–72 bytes UTF-8 |
| name | string 1–80 |
| birthDate | string YYYY-MM-DD, fecha válida, edad >=18 al registrar/editar |
| bio | string 0–300, default vacío |
| interests | string[] catálogo fijo, 2–10 distintos |
| avatarColor | enum purple, red, teal, blue, orange, slate, magenta |
| avatarMediaId | ObjectId media nullable |
| photoIds | ObjectId[] media, máximo 6, sin duplicados |

Índices unique username/email; interests multikey. Búsqueda por nombre/username con regex escapada y longitud limitada; apropiada al tamaño académico, revisar escala si crece. Avatar iniciales de name y color persistido; elegir otro color no requiere imagen. Edad derivada de fecha de nacimiento, nunca persistida. DOB privada, edad visible. Intereses canónicos: music, movies, gaming, sports, fitness, travel, food, cooking, reading, art, photography, tech, fashion, nature, pets, dancing, languages, volunteering, anime.

## friendships
| Campo | Tipo / reglas |
|---|---|
| _id | ObjectId |
| userA, userB | ObjectId users, orden lexicográfico de IDs, distintos |
| requesterId, recipientId | ObjectId users, exactamente los dos del par |
| status | pending, accepted, rejected, cancelled, removed |
| respondedAt | Date nullable |

Unique `(userA,userB)`; `(recipientId,status,createdAt)`, `(requesterId,status,createdAt)`, `(userA,status)`, `(userB,status)`. Una única relación por par, no duplicar array de amigos en user. `pending → accepted/rejected/cancelled`; `accepted → removed`; estados rejected/cancelled/removed → pending con nuevo emisor/receptor, reset respondedAt. `createdAt` original; updatedAt para nuevo envío (orden de solicitudes por updatedAt asc; index adicional recipientId,status,updatedAt). Aceptar genera o recupera chat único, no crea un segundo chat tras rematch.

## chats
| Campo | Tipo / reglas |
|---|---|
| _id | ObjectId |
| friendshipId | ObjectId friendships, unique |
| userA,userB | ObjectId users, copia inmutable del par |
| canSend | boolean, sincronizado con accepted en transacción |
| lastMessageId | ObjectId messages nullable |
| lastMessageAt | Date nullable |
| readA,readB | `{messageId:ObjectId,createdAt:Date}` nullable |

Índices unique friendshipId; `(userA,lastMessageAt)`, `(userB,lastMessageAt)`. Lista de chats incluye vacíos tras match. UnreadCount se calcula contando mensajes ajenos posteriores a cursor de lectura (tupla createdAt/_id). No contar mensajes propios. El permiso de envío requiere amistad accepted y canSend. En unfriend conservar historial y bloquear nuevos mensajes; rematch reactiva. `lastMessageAt` nulo usa createdAt para ordenar.

## messages
| Campo | Tipo / reglas |
|---|---|
| _id | ObjectId |
| chatId | ObjectId chats obligatorio |
| senderId | ObjectId users, participante |
| clientMessageId | string UUID, generado por cliente |
| type | text o image |
| text | string 1–2000 si text; null si image |
| mediaId | ObjectId media si image; null si text |

Índice `(chatId,createdAt:-1,_id:-1)` para cursor estable; unique `(chatId,senderId,clientMessageId)`. Fecha de servidor. Una imagen por mensaje, sin captions para MVP. Persistir antes de publicar; usar ack e idempotencia. No edición/borrado individual de mensajes en MVP.

## media
| Campo | Tipo / reglas |
|---|---|
| _id | ObjectId |
| ownerId | ObjectId users |
| purpose | avatar, profile, chat |
| chatId | ObjectId chats solo si purpose chat |
| storageKey | string unique (objeto privado) |
| mimeType | image/jpeg, image/png, image/webp |
| size | entero 1–5242880 bytes |
| status | staged, attached, deleting |

Índices `(ownerId,purpose)`, `(status,createdAt)`, unique storageKey. Solo reutilizar mismo mediaId en reintento del mismo mensaje; un adjunto por vínculo. No guardar bytes en Mongo. Archivo staged visible solo dueño, attached con permisos del recurso asociado, deleting inaccesible. Limpieza periódica elimina objeto y luego documento; reintentar si falla. No usar TTL Mongo para borrar metadata sin borrar objeto.

## posts
| Campo | Tipo / reglas |
|---|---|
| _id | ObjectId |
| authorId | ObjectId users |
| text | string 1–500, trim |

Índice `(authorId,createdAt:-1,_id:-1)`. Mural de texto propio, lectura dueño/amigos; sin likes/comentarios/feed. Editar no cambia createdAt.

## Integridad y eliminación
Mongo no aplica FK: services verifican referencias. Operaciones relacionadas (aceptar/remover, enviar mensaje, asociar media, actualizar lectura y eliminar cuenta) usan transacciones de Atlas donde corresponda. Al enviar y al remover escribir chat para provocar conflicto y reintento ante concurrencia. Validar cuenta activa en transacciones mutadoras y coordinar borrado mediante escritura de usuario/estado de eliminación si se necesita; revocar sockets. Borrar cuenta elimina usuario, posts, friendships, chats de ambos participantes, mensajes de dichos chats (incluidos del amigo) y marca media propia y adjuntos de chats eliminados como deleting, conservando metadata hasta limpieza del storage. No conservar huérfanos ni devolver datos de cuenta eliminada. Esta política destructiva para ambos historiales está pendiente de aprobación. Para evitar carreras de borrado, añadir campo interno `deletingAt` Date nullable a users y rechazar nuevas operaciones del usuario o sobre él mientras exista; ejecutar limpieza transaccional e idempotente, script de recuperación si falla. Para implementación académica limitar a una instancia del backend; serializar operaciones por usuario/par en services y mantener restricciones DB.

## Casos de prueba
Registro sin imagen, duplicados y edad; permisos entre desconocidos/amigos; solicitudes cruzadas simultáneas; aceptar dos veces no duplica chat; unfriend impide envío por REST y socket; rematch recupera chat; retry no duplica mensaje; paginación sin saltos; imagen ajena rechazada; cuenta eliminada invalida JWT y socket, no quedan referencias activas ni archivos accesibles.
