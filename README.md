# Friends

> Plan de implementación, pendiente de aprobación. Interfaz en inglés; documentación en español.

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
Un monorepo, dos aplicaciones independientes. El backend es la única puerta de acceso a datos y archivos. Se conserva el patrón de [movies-app](https://github.com/marielvcmr/movies-app).

```text
friends/
  README.md
  backend/
    README.md
    docs/DESIGN.md
  frontend/
    README.md
  design/
    mockups.html
    database.mmd
    database.svg
```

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
- [Mockups interactivos](design/mockups.html)
- [Diagrama de datos](design/database.svg)

## Decisiones propuestas para validar
Mayores de 18 (referencia visual, no exigencia docente); 2–10 intereses; máximo 6 fotos adicionales; mural solo entre amigos; chat solo entre amigos; no roles ni feed global. Al borrar cuenta, eliminación definitiva de sus relaciones, conversaciones y archivos asociados. Sin notificaciones push ni grupos en esta versión. Almacenamiento de imágenes privado compatible S3; proveedor por decidir. Socket.IO forzado a transporte WebSocket (no protocolo WebSocket crudo). Nombre provisional Friends.
