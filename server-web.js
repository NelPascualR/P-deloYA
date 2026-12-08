
require('dotenv').config();

const express = require('express');
const path = require('path');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();

const PORT = Number(process.env.WEB_PORT || process.env.PORT) || 3000;
const API_URL = (process.env.API_URL || 'http://localhost:4000').replace(/\/+$/, '');

app.engine('hbs', require('express-handlebars').engine({
    extname: '.hbs',
    defaultLayout: 'main',
    layoutsDir: path.join(__dirname, 'views', 'layouts'),
    partialsDir: path.join(__dirname, 'views', 'partials')
}));

app.set('view engine', 'hbs');
app.set('views', path.join(__dirname, 'views'));

// Reenviar solicitudes de la API al servidor independiente.
app.use('/api', createProxyMiddleware({
    target: API_URL,
    changeOrigin: true,
    pathRewrite: (requestPath) => `/api${requestPath}`
}));

// Reenviar las imágenes al servidor API.
app.use('/uploads', createProxyMiddleware({
    target: API_URL,
    changeOrigin: true,
    pathRewrite: (requestPath) => `/uploads${requestPath}`
}));

// Archivos públicos: CSS, JavaScript y otros recursos.
app.use(express.static(path.join(__dirname, 'public')));

// Páginas de PídeloYA.
app.get('/', (req, res) => {
    res.render('auth/login', { title: 'Iniciar sesión' });
});

app.get('/register', (req, res) => {
    res.render('auth/register', { title: 'Crear cuenta' });
});

app.get('/commerce/register', (req, res) => {
    res.render('commerce/register', { title: 'Registrar comercio' });
});

app.get('/delivery/register', (req, res) => {
    res.render('auth/register-delivery', {
        title: 'Registro de repartidor | PídeloYA'
    });
});

app.get('/admin', (req, res) => {
    res.render('admin/dashboard', {
        title: 'Panel de administración | PídeloYA',
        pageCss: 'admin.css'
    });
});

app.get('/commerce', (req, res) => {
    res.render('commerce/dashboard', {
        title: 'Panel del comercio',
        pageCss: 'commerce.css'
    });
});

app.get('/commerce/inventory', (req, res) => {
    res.render('commerce/inventory', {
        title: 'Gestión de inventario',
        pageCss: 'inventory.css'
    });
});

app.get('/delivery', (req, res) => {
    res.render('delivery/dashboard', {
        title: 'Panel del repartidor',
        pageCss: 'delivery.css'
    });
});

app.get('/client', (req, res) => {
    res.render('client/dashboard', {
        title: 'Panel del cliente',
        pageCss: 'client.css'
    });
});

app.get('/forgot-password', (req, res) => {
    res.render('auth/forgot-password', {
        title: 'Recuperar contraseña'
    });
});

app.get('/reset-password', (req, res) => {
    res.render('auth/reset-password', {
        title: 'Nueva contraseña'
    });
});

app.get('/health', (req, res) => {
    res.json({
        success: true,
        status: 'OK',
        application: 'PídeloYA Web',
        message: 'Aplicación web funcionando correctamente'
    });
});

app.use((req, res) => {
    res.status(404).send('Página no encontrada');
});

app.listen(PORT, '0.0.0.0', () => {
    console.log('====================================');
    console.log(' PídeloYA WEB iniciado correctamente');
    console.log(` Puerto: ${PORT}`);
    console.log(` API: ${API_URL}`);
    console.log('====================================');
});
