# Friends 👥

Aplicación móvil Android para descubrir personas por intereses, enviar solicitudes, aceptar o rechazar amistades y conversar en tiempo real.

## Alcance
- Registro en tres pasos, inicio/cierre de sesión, edición y eliminación de cuenta. Foto opcional con avatar de iniciales y color.
- Explore: perfiles no amigos, coincidencias de intereses, búsqueda secundaria. Requests: recibidas (swipe izquierda rechaza, derecha acepta; también botones) y enviadas (cancelar).
- Friends: lista, perfiles y eliminación de amistad. Match al aceptar una solicitud.
- Chats individuales entre amigos: texto, imágenes, fechas relativas e historial persistente. Al eliminar amistad, historial solo lectura; al volver a ser amigos se habilita nuevamente.
- Perfil: nombre, username, edad, descripción, intereses, hasta seis fotos y mural propio (texto, crear/editar/borrar); amigos pueden ver el mural. Todos tienen iguales permisos.

## Arquitectura
```mermaid
flowchart LR
 APP[React Native + Expo] -->|HTTPS + JWT| API[Express REST]
 APP <-->|Socket.IO sobre WebSocket + JWT| WS[Socket server]
 API --> S[Services]
 WS --> S
 S --> DB[(MongoDB Atlas)]
 S --> IMG[Almacenamiento privado de imágenes]
```
Un monorepo, dos aplicaciones independientes. El backend es la única puerta de acceso a datos y archivos.

## Plan general
1. Aprobar mockups, reglas, modelo de datos y contratos API/socket.
2. Configurar VS Code, Node LTS (>=22 compatible con SDK), pnpm, Git, Expo y Atlas; crear ambos proyectos y variables de entorno.
3. Implementar backend: autenticación, perfiles, imágenes, amistades, mural y chat; verificar contratos con pruebas.
4. Implementar frontend: navegación, componentes y pantallas; conectar REST y luego sockets.
5. Probar con dos cuentas y dos clientes, reinicio/reconexión, permisos y eliminación; desplegar API HTTPS/WSS y generar APK Android con EAS.

## Documentación
- [Backend](backend/README.md)
- [Diseño de base de datos](backend/docs/DESIGN.md)
- [Frontend](frontend/README.md)

## Decisiones del proyecto
Registro restringido a usuarios mayores de 18 años, validado en backend; selección de 2–10 intereses; máximo 6 fotos adicionales, excluyendo el avatar principal; mural visible solo para amigos y propietario; chat habilitado únicamente entre amigos. Todos los usuarios tienen los mismos permisos, sin roles ni feed global. Al eliminar una cuenta, se eliminan sus relaciones, conversaciones, mensajes y archivos asociados. Sin notificaciones push ni grupos en esta versión. Almacenamiento privado de imágenes compatible con S3; proveedor por decidir. Socket.IO utilizando transporte WebSocket. Nombre provisional Friends.