# Autorización de viaje de menor

Página web estática (GitHub Pages). El acudiente diligencia el formulario en el celular, firma en pantalla, acepta las declaraciones legales y la aplicación genera un PDF, lo guarda automáticamente en el Google Drive del organizador y permite compartirlo por WhatsApp.

Los textos del evento (destino, fecha, banda) se editan en `config.js`.

## Configuración (organizador)

1. En Google Drive cree una carpeta (por ejemplo "Autorizaciones viaje") y copie su ID: es la parte final de la URL `https://drive.google.com/drive/folders/<ID>`.
2. Opcional: cree una hoja de cálculo de Google y copie su ID (`https://docs.google.com/spreadsheets/d/<ID>/edit`). Se agrega una fila por autorización.
3. Entre a <https://script.google.com>, cree un proyecto nuevo y pegue el contenido de `apps-script/Code.gs`.
4. Ajuste `FOLDER_ID` (y `SHEET_ID` si usa hoja).
5. **Implementar > Nueva implementación > Aplicación web**. Ejecutar como: **Yo**. Quién tiene acceso: **Cualquier persona**.
6. Autorice los permisos solicitados (Drive y, si aplica, Hojas de cálculo).
7. Copie la URL que termina en `/exec` y péguela en `APPS_SCRIPT_URL` de `config.js`.
8. Haga commit y push; GitHub Pages publica el cambio.

Si modifica `Code.gs`, para conservar la misma URL use **Implementar > Administrar implementaciones > editar (lápiz) > Versión nueva**. Una "Nueva implementación" genera otra URL.

Mientras `APPS_SCRIPT_URL` esté vacío, la página funciona pero no guarda en Drive (muestra "almacenamiento no configurado"); aún se puede descargar o compartir el PDF.

## Privacidad

No se guarda ningún dato en el navegador ni en este repositorio. Los datos y el PDF viajan únicamente a la cuenta de Google Drive del organizador. El PDF incluye una constancia con fecha/hora (America/Bogota), identificador único y huella SHA-256 de la firma.
