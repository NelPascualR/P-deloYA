
const mongoose = require('mongoose');

const commerceSchema = new mongoose.Schema(
    {
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },

        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },

        description: {
            type: String,
            trim: true,
            maxlength: 500
        },

        type: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'CommerceType',
            required: true
        },

        logo: {
            type: String,
            default: null
        },

        phone: {
            type: String,
            trim: true,
            required: true
        },

        email: {
            type: String,
            trim: true,
            lowercase: true
        },

        address: {
            street: {
                type: String,
                required: true,
                trim: true
            },

            sector: {
                type: String,
                trim: true
            },

            city: {
                type: String,
                required: true,
                trim: true
            },

            province: {
                type: String,
                required: true,
                trim: true
            },

            reference: {
                type: String,
                trim: true
            }
        },

        status: {
            type: String,
            enum: ['Pending', 'Active', 'Inactive'],
            default: 'Pending'
        },

        isOpen: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model('Commerce', commerceSchema);
