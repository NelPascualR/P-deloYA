
const express = require('express');
const router = express.Router();

const notificationController = require('../../controllers/notificationController');
const { authenticate } = require('../../middlewares/auth');

// Todas las rutas requieren autenticación
router.use(authenticate);

// Consultar mis notificaciones
router.get(
    '/',
    notificationController.getNotifications
);

// Marcar una notificación como leída
router.put(
    '/:id/read',
    notificationController.markAsRead
);

// Marcar todas como leídas
router.put(
    '/read-all',
    notificationController.markAllAsRead
);

// Eliminar una notificación
router.delete(
    '/:id',
    notificationController.deleteNotification
);

module.exports = router;
