
const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    label: {
        type: String,
        required: [true, 'El nombre de la dirección es obligatorio'],
        trim: true,
        maxlength: 50
    },

    street: {
        type: String,
        required: [true, 'La calle es obligatoria'],
        trim: true
    },

    sector: {
        type: String,
        trim: true,
        default: ''
    },

    city: {
        type: String,
        required: [true, 'La ciudad es obligatoria'],
        trim: true
    },

    province: {
        type: String,
        required: [true, 'La provincia es obligatoria'],
        trim: true
    },

    reference: {
        type: String,
        trim: true,
        default: ''
    },

    isDefault: {
        type: Boolean,
        default: false
    }

}, {
    timestamps: true
});

const Address = mongoose.model('Address', addressSchema);

module.exports = Address;
