require('dotenv').config();

const express = require('express');
const { engine } = require('express-handlebars');
const methodOverride = require('method-override');

const connectDB = require('./config/database');
const apiRoutes = require('./routes/api');

const { swaggerUi, swaggerDocument } = require('./config/swagger');

const {
    notFound,
    errorHandler
} = require('./middlewares/errorHandler');

const app = express();
const PORT = process.env.PORT || 3000;

// Configuración de Handlebars
app.engine('hbs', engine({
    extname: '.hbs',
    defaultLayout: 'main',
    layoutsDir: './views/layouts',
    partialsDir: './views/partials'
}));

app.set('view engine', 'hbs');
app.set('views', './views');

// Middlewares generales
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(methodOverride('_method'));

// Archivos públicos
app.use(express.static('public'));

// Página principal: inicio de sesión
app.get('/', (req, res) => {
    res.render('auth/login', {
        title: 'Iniciar sesión'
    });
});

// Registro de clientes
app.get('/register', (req, res) => {
    res.render('auth/register', {
        title: 'Crear cuenta'
    });
});

// Registro de comercios
app.get('/commerce/register', (req, res) => {
    res.render('commerce/register', {
        title: 'Registrar comercio'
    });
});

// Registro de Delivery
app.get('/delivery/register', (req, res) => {
    res.render('auth/register-delivery', {
        title: 'Registro de repartidor | PídeloYA'
    });
});

// Panel del administrador
app.get('/admin', (req, res) => {
    res.render('admin/dashboard', {
        title: 'Panel de administración | PídeloYA',
        pageCss: 'admin.css'
    });
});

// Panel del propietario del comercio
app.get('/commerce', (req, res) => {
    res.render('commerce/dashboard', {
        title: 'Panel del comercio',
        pageCss: 'commerce.css'
    });
});

// Gestión de productos y categorías del comercio
app.get('/commerce/inventory', (req, res) => {
    res.render('commerce/inventory', {
        title: 'Gestión de inventario',
        pageCss: 'inventory.css'
    });
});

// Panel del repartidor
app.get('/delivery', (req, res) => {
    res.render('delivery/dashboard', {
        title: 'Panel del repartidor',
        pageCss: 'delivery.css'
    });
});

// Panel del cliente
app.get('/client', (req, res) => {
    res.render('client/dashboard', {
        title: 'Panel del cliente',
        pageCss: 'client.css'
    });
});

// Página para solicitar recuperación de contraseña
app.get('/forgot-password', (req, res) => {
    res.render('auth/forgot-password', {
        title: 'Recuperar contraseña'
    });
});

// Página para establecer una nueva contraseña
app.get('/reset-password', (req, res) => {
    res.render('auth/reset-password', {
        title: 'Nueva contraseña'
    });
});

// Comprobar estado del servidor
app.get('/health', (req, res) => {
    res.json({
        success: true,
        status: 'OK',
        application: 'PídeloYA',
        message: 'Servidor funcionando correctamente'
    });
});

// Documentación Swagger
app.use(
    '/api-docs',
    swaggerUi.serve,
    swaggerUi.setup(swaggerDocument)
);

// Todas las rutas de la API
app.use('/api', apiRoutes);

// Manejo de rutas y errores
app.use(notFound);
app.use(errorHandler);

// Iniciar servidor y conectar MongoDB
const startServer = async () => {
    try {
        await connectDB();

        app.listen(PORT, () => {
            console.log('====================================');
            console.log(' PídeloYA iniciado correctamente');
            console.log(` URL: http://localhost:${PORT}`);
            console.log(` API: http://localhost:${PORT}/api`);
            console.log(` Swagger: http://localhost:${PORT}/api-docs`);
            console.log('====================================');
        });

    } catch (error) {
        console.error('No se pudo iniciar el servidor:', error.message);
        process.exit(1);
    }
};

startServer();