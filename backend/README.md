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

El servidor usa las variables de entorno `DB_HOST`, `DB_PORT`, `DB_NAME`,
`DB_USER`, `DB_PASS`, `JWT_SECRET`, `PORT` y `CORS_ORIGINS`. Mantener las
credenciales fuera del repositorio y configurar `JWT_SECRET` en el servidor.
