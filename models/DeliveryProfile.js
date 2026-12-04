
const mongoose = require('mongoose');

const deliveryProfileSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true
    },

    isAvailable: {
        type: Boolean,
        default: false
    },

    vehicleType: {
        type: String,
        enum: ['Motorcycle', 'Bicycle', 'Car', 'Other'],
        default: 'Motorcycle'
    },

    vehicleDescription: {
        type: String,
        trim: true,
        default: ''
    },

    currentOrder: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order',
        default: null
    }

}, {
    timestamps: true
});

const DeliveryProfile = mongoose.model(
    'DeliveryProfile',
    deliveryProfileSchema
);

module.exports = DeliveryProfile;
