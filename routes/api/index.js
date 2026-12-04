
const express = require('express');
const router = express.Router();

// Importar las rutas de cada módulo
const authRoutes = require('./authRoutes');
const userRoutes = require('./userRoutes');
const addressRoutes = require('./addressRoutes');
const commerceRoutes = require('./commerceRoutes');
const categoryRoutes = require('./categoryRoutes');
const productRoutes = require('./productRoutes');
const favoriteRoutes = require('./favoriteRoutes');
const cartRoutes = require('./cartRoutes');
const orderRoutes = require('./orderRoutes');
const deliveryRoutes = require('./deliveryRoutes');
const notificationRoutes = require('./notificationRoutes');
const adminRoutes = require('./adminRoutes');
const configurationRoutes = require('./configurationRoutes');
const reviewRoutes = require('./reviewRoutes');

// Registrar las rutas
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/addresses', addressRoutes);
router.use('/commerces', commerceRoutes);
router.use('/categories', categoryRoutes);
router.use('/products', productRoutes);
router.use('/favorites', favoriteRoutes);
router.use('/cart', cartRoutes);
router.use('/orders', orderRoutes);
router.use('/delivery', deliveryRoutes);
router.use('/notifications', notificationRoutes);
router.use('/admin', adminRoutes);
router.use('/configurations', configurationRoutes);
router.use('/reviews', reviewRoutes);

module.exports = router;
