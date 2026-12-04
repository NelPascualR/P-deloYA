
const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 120
    },

    message: {
        type: String,
        required: true,
        trim: true,
        maxlength: 500
    },

    type: {
        type: String,
        enum: [
            'Order',
            'Account',
            'Commerce',
            'Delivery',
            'System'
        ],
        default: 'System'
    },

    relatedOrder: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order',
        default: null
    },

    isRead: {
        type: Boolean,
        default: false
    }

}, {
    timestamps: true
});

notificationSchema.index({ user: 1, isRead: 1 });

const Notification = mongoose.model(
    'Notification',
    notificationSchema
);

module.exports = Notification;
