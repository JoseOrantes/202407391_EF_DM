# InspectaApp

Aplicación Ionic para inspecciones con evidencia fotográfica. El código del
servidor y las instrucciones de configuración están en [backend](./backend/README.md).

## Envío de fotografías

La aplicación envía las fotografías en Base64 dentro de la solicitud JSON. Se
eligió este formato para usar una sola petición con los datos y la evidencia,
sin configurar carga multipart ni almacenamiento externo. Base64 incrementa
el tamaño del envío aproximadamente un tercio, por lo que la cámara debe
reducir la calidad o las dimensiones antes del envío. El backend guarda los
bytes originales en MariaDB y sirve cada foto mediante una URL autenticada.
La captura utiliza la cámara de Android, solicita su permiso y limita las
imágenes a 1280 × 1280 y calidad 70. Para evitar sustituir la cámara por un
selector de archivos, la captura se habilita únicamente en Android.

La aplicación requiere sincronizar Capacitor y probar la cámara en un
dispositivo Android físico; la ejecución en el navegador no sustituye esta
prueba.
