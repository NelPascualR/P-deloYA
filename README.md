
# PídeloYA

Plataforma web de pedidos y delivery que conecta clientes, comercios y repartidores en un mismo sistema.

## Tecnologías utilizadas

- Node.js
- Express.js
- MongoDB y Mongoose
- Express Handlebars
- Bootstrap
- JSON Web Tokens (JWT)
- Multer
- Nodemailer
- Swagger

## Requisitos

- Node.js
- npm
- MongoDB local o una conexión a MongoDB Atlas
- Visual Studio Code (recomendado)

## Instalación

1. Clonar el repositorio:

   git clone https://github.com/NelPascualR/P-deloYA.git

2. Entrar en la carpeta del proyecto:

   cd P-deloYA

3. Instalar las dependencias:

   npm install

4. Crear una copia del archivo de configuración:

   Copiar `.env.example` y nombrar la copia `.env`.

5. Configurar las variables de entorno en `.env`, especialmente:

   - MONGODB_URI
   - JWT_SECRET
   - JWT_EXPIRES_IN

## Ejecución local

PídeloYA está organizado en dos servicios independientes.

### Servidor API

Abrir una terminal y ejecutar:

    npm run start:api

La API utiliza el puerto 4000 por defecto.

Documentación Swagger:

    http://localhost:4000/api-docs

### Servidor WEB

Abrir una segunda terminal y ejecutar:

    npm run start:web

La aplicación WEB utiliza el puerto 3000 por defecto.

Acceso:

    http://localhost:3000

## Modos de desarrollo

Servidor API:

    npm run dev:api

Servidor WEB:

    npm run dev:web

## Arquitectura

- `server-api.js`: servidor de la API y conexión con la base de datos.
- `server-web.js`: servidor de la aplicación web.
- `server.js`: servidor de la versión original.
- `controllers/`: lógica de controladores.
- `models/`: modelos de datos.
- `routes/`: rutas de la aplicación.
- `middlewares/`: middleware.
- `views/`: vistas Handlebars.
- `public/`: archivos estáticos, CSS, JavaScript e imágenes.
- `config/`: configuración de la aplicación.

## Seguridad

- Las credenciales y variables privadas deben mantenerse en `.env`.
- El archivo `.env` no debe subirse al repositorio.
- `.env.example` contiene una plantilla sin credenciales reales.
- Se debe utilizar una clave JWT segura en producción.

## Autor

Nel Pascual

Proyecto final de Programación Web.
