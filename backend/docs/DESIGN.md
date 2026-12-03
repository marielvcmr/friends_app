# Friends — Diseño de la base de datos

MongoDB Atlas + Mongoose. Seis colecciones; referencias ObjectId, timestamps `createdAt/updatedAt` UTC en todas. No almacenar edad, conteo de amigos ni intereses comunes: se calculan. No almacenar arrays de mensajes en chats.

## users
| Campo | Tipo / reglas |
|---|---|
| _id | ObjectId |
| username | string único y requerido, normalizado a lowercase, de 3–20 caracteres. Solo letras minúsculas, números, puntos y guiones bajos. Regex: `^[a-z0-9._]{3,20}$` |
| email | string único y requerido, normalizado lowercase. Debe verificarse que tenga el formato de un correo |
| passwordHash | string requerido, hash bcrypt, select false. La contraseña original debe tener 8–20 caracteres e incluir al menos una mayúscula, una minúscula, un número y uno de estos caracteres especiales: `. # $ *`. Nunca almacenar la contraseña original |
| name | string, requerido min 2 - max 15 caracteres, solo letras, normalizado con primera letra upper y el resto lowercase  |
| lastName | string, requerido 2–15 caracteres, solo letras, normalizado con primera letra upper y el resto lowercase |
| birthDate | string YYYY-MM-DD, fecha válida, edad >=18 al registrar/editar |
| bio | string 0–300, default vacío |
| interests | string[] catálogo fijo, 2–10 distintos |
| avatarColor | enum purple, red, teal, blue, orange, slate, magenta |
| avatarMediaId | ObjectId media nullable |
| photoIds | ObjectId[] media, máximo 6 fotos adicionales, sin duplicados. No incluye avatarMediaId |
| deletingAt | Date nullable, default null, campo interno no expuesto en DTO |

La fecha se almacena como YYYY-MM-DD. La interfaz puede mostrarla en formato MM/DD/YYYY. La edad mínima de 18 años se valida tanto en el registro como al editar la fecha de nacimiento.
Índices unique username/email; interests multikey. Búsqueda por nombre/username con regex escapada y longitud limitada; apropiada al tamaño académico, revisar escala si crece. Avatar iniciales de name y color persistido; elegir otro color no requiere imagen. Edad derivada de fecha de nacimiento, nunca persistida. DOB privada, edad visible. Intereses canónicos: music, movies, gaming, sports, fitness, travel, food, cooking, reading, art, photography, tech, fashion, nature, pets, dancing, languages, volunteering, anime.

## friendships

| Campo | Tipo / reglas |
|---|---|
| _id | ObjectId |
| userA, userB | ObjectId users, orden lexicográfico de IDs, distintos |
| requesterId | ObjectId users, exactamente uno de los dos del par |
| status | pending, accepted, rejected, cancelled, removed |

Índices:
- Unique `(userA, userB)`.
- `(userA, status, updatedAt)`.
- `(userB, status, updatedAt)`.
- `(requesterId, status, updatedAt)`.

Una única relación por par de usuarios. No duplicar array de amigos en users.

Transiciones de estado:
- pending → accepted/rejected/cancelled.
- accepted → removed.
- rejected/cancelled/removed → pending, actualizando requesterId.

El receptor se obtiene a partir del integrante del par que no corresponde a requesterId.

Las solicitudes recibidas corresponden a relaciones pending en las que participa el usuario y requesterId es distinto de su ID.

Las solicitudes enviadas corresponden a relaciones pending en las que requesterId coincide con el ID del usuario.

Solo el receptor puede aceptar o rechazar una solicitud. Solo el emisor puede cancelarla. Cualquiera de los dos usuarios puede eliminar una amistad aceptada.

createdAt conserva la fecha original de creación de la relación. updatedAt registra la última modificación y permite ordenar las solicitudes pendientes por fecha de envío ascendente.

Aceptar una solicitud genera o recupera un chat único. No se crea un segundo chat tras un rematch.

## chats

| Campo | Tipo / reglas |
|---|---|
| _id | ObjectId |
| friendshipId | ObjectId friendships, requerido, unique |
| lastMessageId | ObjectId messages nullable |
| lastMessageAt | Date nullable |
| readA, readB | {messageId:ObjectId, createdAt:Date} nullable |

Índice unique sobre friendshipId.
Los participantes del chat se obtienen mediante userA y userB de la relación friendships asociada.
readA corresponde a userA y readB corresponde a userB de dicha relación. La lista de chats incluye conversaciones vacías creadas tras un match. unreadCount se calcula contando mensajes ajenos posteriores al cursor de lectura (tupla createdAt/_id). No contar mensajes propios. El cursor de lectura solo puede avanzar y debe referenciar un mensaje perteneciente al chat. Solo los participantes pueden acceder al chat y su historial. El permiso de envío requiere que el status de la amistad asociada sea accepted. Al eliminar una amistad se conserva el historial y se bloquea el envío de nuevos mensajes. Un rematch permite volver a enviar mensajes en el mismo chat. lastMessageId y lastMessageAt se actualizan al persistir un nuevo mensaje. Si lastMessageAt es null, utilizar createdAt para ordenar la conversación.

## messages
| Campo | Tipo / reglas |
|---|---|
| _id | ObjectId |
| chatId | ObjectId chats obligatorio |
| senderId | ObjectId users, participante |
| clientMessageId | string UUID, generado por cliente |
| type | text o image |
| text | string 1–500 si text; null si image |
| mediaId | ObjectId media si image; null si text |

Índice `(chatId,createdAt:-1,_id:-1)` para cursor estable; unique `(chatId,senderId,clientMessageId)`. Fecha de servidor. Una imagen por mensaje, sin captions para MVP. Persistir antes de publicar; usar ack e idempotencia. No edición/borrado individual de mensajes en MVP.

## media

| Campo | Tipo / reglas |
|---|---|
| _id | ObjectId |
| ownerId | ObjectId users |
| purpose | avatar, profile, chat, post |
| chatId | ObjectId chats, requerido si purpose es chat; null en otros casos |
| storageKey | string unique (objeto privado) |
| mimeType | image/jpeg, image/png, image/webp |
| size | Integer, tamaño del archivo en bytes. Máximo 5 MiB (5242880 bytes) |
| status | staged, attached, deleting |

Índices:
- `(ownerId, purpose)`.
- `(status, createdAt)`.
- Unique `storageKey`.

No guardar bytes de imágenes en MongoDB. Almacenar únicamente metadatos y referencias al archivo.

Cada imagen debe pertenecer al usuario que la subió y estar asociada a un único recurso según su purpose:

- avatar: users.avatarMediaId.
- profile: users.photoIds.
- chat: messages.mediaId.
- post: posts.mediaId.

Validar que ownerId corresponda al usuario que realiza la asociación y que purpose coincida con el recurso correspondiente.

Para imágenes de chat, validar también que chatId corresponda a la conversación donde se enviará el mensaje.

Solo reutilizar el mismo mediaId en el reintento de una misma operación idempotente. No asociar una imagen a múltiples recursos.

Estados:
- staged: imagen subida, pendiente de asociación.
- attached: imagen asociada a un recurso.
- deleting: imagen pendiente de eliminación definitiva.

Al asociar una imagen a un recurso, cambiar su status de staged a attached dentro de la misma transacción.

Permisos de lectura:
- staged: visible únicamente para el propietario.
- attached: visible según los permisos del recurso asociado.
- deleting: inaccesible.

Las imágenes de publicaciones solo pueden visualizarse si el usuario tiene permiso para acceder a la publicación correspondiente.

Al eliminar o sustituir una imagen asociada a un recurso, marcar la imagen anterior como deleting.

La limpieza periódica elimina imágenes staged expiradas y archivos deleting. Eliminar primero el objeto del storage y posteriormente el documento de MongoDB. Reintentar si falla.

No utilizar TTL de MongoDB para eliminar metadatos sin eliminar previamente el archivo del storage.

## posts
| Campo | Tipo / reglas |
|---|---|
| _id | ObjectId |
| authorId | ObjectId users, requerido |
| text | string 1–500, trim, nullable |
| mediaId | ObjectId media, nullable |

Índices:
- `(authorId, createdAt:-1, _id:-1)`.
- Unique parcial sobre mediaId cuando su valor es ObjectId.

Mural propio con publicaciones de texto e imágenes.

Cada publicación debe contener texto, una imagen o ambos. No se permiten publicaciones vacías.

Máximo una imagen por publicación.

Si mediaId no es null, la imagen debe:
- Pertenecer al autor de la publicación.
- Tener purpose post.
- Tener status staged al realizar una nueva asociación.
- No estar asociada previamente a otro recurso.

Al crear o actualizar una publicación con una nueva imagen, cambiar el status de dicha imagen a attached.

Solo el propietario puede crear, editar y eliminar sus publicaciones.

Solo el propietario del mural y sus amigos pueden visualizar las publicaciones.

Las publicaciones se ordenan por createdAt descendente.

Editar una publicación no modifica createdAt.

Al eliminar una publicación, marcar su imagen asociada como deleting.

Al sustituir o retirar una imagen durante la edición, marcar la imagen anterior como deleting.

Sin likes, comentarios ni feed general.

## Integridad y eliminación

MongoDB no aplica restricciones FK. Los services verifican la existencia, propiedad y permisos de las referencias.

Las operaciones relacionadas utilizan transacciones de Atlas cuando corresponda:
- Aceptar o eliminar amistades.
- Enviar mensajes.
- Asociar o sustituir imágenes.
- Crear, editar o eliminar publicaciones con imágenes.
- Actualizar cursores de lectura.
- Eliminar cuentas.

Al enviar mensajes y eliminar amistades, escribir sobre el chat correspondiente para provocar un conflicto y reintentar ante operaciones concurrentes.

Validar que las cuentas involucradas estén activas antes de realizar operaciones mutadoras.

Al iniciar la eliminación de una cuenta, establecer deletingAt y rechazar nuevas operaciones del usuario o sobre él. Revocar el acceso y desconectar sus sockets.

Eliminar una cuenta implica:
- Eliminar sus publicaciones.
- Eliminar sus relaciones de amistad.
- Eliminar los chats en los que participa.
- Eliminar los mensajes de dichos chats, incluidos los enviados por otros usuarios.
- Marcar como deleting las imágenes propias y las imágenes adjuntas a los chats eliminados.
- Eliminar el documento del usuario al completar la limpieza de referencias.

Conservar los metadatos de media hasta completar la limpieza del storage.

No conservar referencias huérfanas ni devolver datos de cuentas eliminadas.

Ejecutar la eliminación de forma transaccional e idempotente, con un script de recuperación si falla.

Para la implementación académica, limitar a una instancia del backend, serializar operaciones por usuario/par en services y mantener las restricciones de la base de datos.

## Casos de prueba

- Registro sin imagen, usuarios duplicados y validación de edad.
- Permisos entre desconocidos y amigos.
- Solicitudes cruzadas simultáneas.
- Aceptar dos veces no duplica el chat.
- Cancelar una solicitud pendiente.
- Eliminar una amistad impide enviar nuevos mensajes.
- Rematch recupera el chat existente.
- Reintentar el envío no duplica mensajes.
- Paginación de mensajes sin saltos ni duplicados.
- Imagen perteneciente a otro usuario rechazada.
- Publicaciones de texto, imagen o ambos.
- Publicaciones vacías rechazadas.
- Imágenes con purpose incorrecto rechazadas.
- Reutilización de imágenes ya asociadas rechazada.
- Sustituir o eliminar una imagen de una publicación marca la anterior como deleting.
- Usuarios no amigos no pueden acceder al mural ni a sus imágenes.
- Cuenta eliminada invalida JWT y socket.
- No quedan referencias activas ni archivos accesibles de cuentas eliminadas.