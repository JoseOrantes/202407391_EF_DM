# Backend de InspectaApp

El proyecto conserva los endpoints anteriores y agrega `GET` y `PUT` en
`/api/inspecta/perfil`. Ambas rutas requieren el token del login y utilizan
únicamente el identificador de usuario contenido en él.

Antes de desplegar esta versión, ejecutar `sql/01_inspecta_profiles.sql` en la
base de datos existente, después de realizar un respaldo. El script crea una
tabla nueva y no modifica las tablas `users` ni `profiles`; debe ejecutarse
solo una vez.

Mientras no exista un perfil de InspectaApp, el endpoint devuelve el nombre y
teléfono existentes cuando estén disponibles. Al guardar, los cuatro campos se
almacenan en la nueva tabla, sin sobrescribir los perfiles de la aplicación
anterior.

Para las inspecciones, ejecutar también `sql/02_inspecciones.sql` una sola vez
en la misma base, después de realizar un respaldo. El script crea cuatro tablas
y carga cuatro tipos de inspección.

Todos los siguientes endpoints requieren `Authorization: Bearer <token>`:

| Método | Ruta | Uso |
| --- | --- | --- |
| GET | `/api/inspecta/tipos-inspeccion` | Catálogo de tipos. |
| POST | `/api/inspecta/inspecciones` | Crear una inspección y sus fotos. |
| GET | `/api/inspecta/inspecciones?estado=conforme` | Listar las inspecciones propias; el filtro es opcional y acepta `conforme` o `no_conforme`. |
| GET | `/api/inspecta/inspecciones/:id` | Detalle de una inspección propia. |
| DELETE | `/api/inspecta/inspecciones/:id` | Eliminar una inspección propia y sus fotos. |
| GET | `/api/inspecta/fotos/:id` | Obtener una foto de una inspección propia. |

Ejemplo del cuerpo de creación:

```json
{
  "nombreSitio": "Bodega central",
  "tipoId": 1,
  "fechaInspeccion": "2026-01-15",
  "estado": "no_conforme",
  "severidad": "critica",
  "observaciones": "Se encontraron equipos que necesitan reparación.",
  "requiereSeguimiento": true,
  "fechaSeguimiento": "2026-01-20",
  "fotos": [
    { "mimeType": "image/jpeg", "base64": "<foto 1 sin prefijo data:>" },
    { "mimeType": "image/jpeg", "base64": "<foto 2 sin prefijo data:>" }
  ]
}
```

La API acepta de una a tres fotos JPEG o PNG, hasta 5 MiB por foto; una
severidad crítica requiere dos. Las fechas se reciben como `AAAA-MM-DD`; para
validar fechas futuras se usa la fecha de Guatemala. El correlativo es único
por usuario y no se reutiliza al eliminar una inspección; al llegar a 999 la
API responde `409`. Las URL de las fotos también requieren el token, por lo
que el cliente debe solicitar los archivos autenticados y mostrarlos como Blob.
El proxy inverso debe permitir cuerpos de al menos 21 MiB y MariaDB debe tener
un `max_allowed_packet` suficiente para cada fotografía.

El servidor usa las variables de entorno `DB_HOST`, `DB_PORT`, `DB_NAME`,
`DB_USER`, `DB_PASS`, `JWT_SECRET`, `PORT` y `CORS_ORIGINS`. Mantener las
credenciales fuera del repositorio y configurar `JWT_SECRET` en el servidor.

Para comprobar las rutas sin conectarse a la base de datos, compilar el backend
y ejecutar `npm test`. Las pruebas reemplazan el acceso a la base con datos
simulados y no modifican datos reales. Las pruebas de integración de
inspecciones solo se ejecutan con `INSPECTA_TEST_DB=1`, `INSPECTA_TEST_SOCKET`
con la ruta absoluta de un socket local y una base local dedicada cuyo nombre
comience por `inspecta_ephemeral_`; requieren preparar esa base con el esquema
y los scripts SQL antes de ejecutar las pruebas.
