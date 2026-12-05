# Friends 👥

Aplicación móvil Android para descubrir personas por intereses, enviar solicitudes, aceptar o rechazar amistades y conversar en tiempo real.

## Alcance
- Registro en tres pasos, inicio/cierre de sesión, edición y eliminación de cuenta. Foto opcional con avatar de iniciales y color.
- Explore: perfiles no amigos, coincidencias de intereses, búsqueda secundaria. Requests: recibidas (swipe izquierda rechaza, derecha acepta; también botones) y enviadas (cancelar).
- Friends: lista, perfiles y eliminación de amistad. Match al aceptar una solicitud.
- Chats individuales entre amigos: texto, imágenes, fechas relativas e historial persistente. Al eliminar amistad, historial solo lectura; al volver a ser amigos se habilita nuevamente.
- Perfil: nombre, username, edad, descripción, intereses, avatar y muro propio. El usuario puede crear, editar y borrar publicaciones de texto, una imagen o ambos. Sus amigos pueden ver el muro. Todos tienen iguales permisos.

## Arquitectura
```mermaid
flowchart LR
 APP[React Native + Expo] -->|HTTPS + JWT| API[Express REST]
 APP <-->|Socket.IO sobre WebSocket + JWT| WS[Socket server]
 API --> S[Services]
 WS --> S
 S --> DB[(MongoDB Atlas)]
 S --> IMG[Cloudinary privado]
```
Un monorepo, dos aplicaciones independientes. El backend es la única puerta de acceso a datos y archivos.

## Documentación
- [Backend](backend/README.md)
- [Diseño de base de datos](backend/docs/DESIGN.md)
- [Frontend](frontend/README.md)

## Decisiones adicionales tomadas en el proyecto
* Registro restringido a usuarios mayores de 18 años, validado en backend. * Cada usuario selecciona de 2 a 10 intereses. 
* El perfil muestra el avatar y las imágenes de las publicaciones del muro, con un máximo de una imagen por publicación. 
* El muro es visible para su propietario y sus amigos. El chat se habilita entre amigos.
* Todos los usuarios tienen los mismos permisos, sin roles ni feed global. Al eliminar una cuenta, se eliminan sus relaciones, conversaciones, mensajes y archivos asociados.
* Cloudinary almacena las imágenes como recursos autenticados y el backend controla el acceso. 
* Socket.IO utiliza transporte WebSocket.

Proyecto realizado por:
* Marielv Mavarez
* Mariangeles Mavarez

Para la materia Programacion de Dispositivos Moviles