
const Notification = require('../models/Notification');

// Consultar las notificaciones del usuario
const getNotifications = async (req, res, next) => {
    try {
        const notifications = await Notification.find({
            user: req.user.id
        }).sort({ createdAt: -1 });

        const unreadCount = await Notification.countDocuments({
            user: req.user.id,
            isRead: false
        });

        res.json({
            success: true,
            total: notifications.length,
            unreadCount,
            notifications
        });

    } catch (error) {
        next(error);
    }
};

// Marcar una notificación como leída
const markAsRead = async (req, res, next) => {
    try {
        const notification = await Notification.findOneAndUpdate(
            {
                _id: req.params.id,
                user: req.user.id
            },
            {
                isRead: true
            },
            {
                new: true
            }
        );

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró la notificación'
            });
        }

        res.json({
            success: true,
            message: 'Notificación marcada como leída',
            notification
        });

    } catch (error) {
        next(error);
    }
};

// Marcar todas las notificaciones como leídas
const markAllAsRead = async (req, res, next) => {
    try {
        await Notification.updateMany(
            {
                user: req.user.id,
                isRead: false
            },
            {
                isRead: true
            }
        );

        res.json({
            success: true,
            message: 'Todas las notificaciones fueron marcadas como leídas'
        });

    } catch (error) {
        next(error);
    }
};

// Eliminar una notificación
const deleteNotification = async (req, res, next) => {
    try {
        const notification = await Notification.findOneAndDelete({
            _id: req.params.id,
            user: req.user.id
        });

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró la notificación'
            });
        }

        res.json({
            success: true,
            message: 'Notificación eliminada correctamente'
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    getNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification
};
