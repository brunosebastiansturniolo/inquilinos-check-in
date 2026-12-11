# Portal de check-in para huéspedes

Frontend Angular independiente para que los huéspedes envíen sus datos de check-in sin acceder al panel del propietario.

## Desarrollo local

1. Iniciá el backend de Nido Sereno en `http://localhost:8080`.
2. Desde esta carpeta ejecutá `npm install` y `npm start`.
3. El portal queda disponible en `http://localhost:4300/`; el enlace de acceso incluye el identificador de la reserva y el huésped ingresa la palabra que le compartió el propietario.

El portal envía cada formulario del teléfono como un único grupo a la API. Los datos no se guardan en el almacenamiento local del navegador y se pierden al cerrar o recargar la página antes del envío.

## Publicación en GitHub Pages

1. En GitHub, abrí `Settings > Pages` y elegí `Deploy from a branch`, rama `gh-pages` y carpeta `/(root)`. Este paso se hace una sola vez.
2. Desde esta carpeta ejecutá `npx ng deploy`. Angular compila la configuración de producción y publica `dist/inquilinos-check-in/browser` en la rama `gh-pages` del repositorio configurado en `angular.json`.
3. La página queda en `https://brunosebastiansturniolo.github.io/inquilinos-check-in/`. El frontend propietario debe usar esa URL en `guestCheckInUrl`.

Antes de publicar, verificá `apiUrl` en `src/environments/environment.prod.ts` y configurá `GUEST_CHECK_IN_ORIGIN` en el backend con el origen `https://brunosebastiansturniolo.github.io` (sin la ruta del repositorio) para habilitar CORS.

La duración del acceso y su cierre se validan en el backend; el contador del navegador solo informa el tiempo restante.