
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const { USER_ROLES, USER_STATUS } = require('../utils/constants');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'El nombre es obligatorio'],
        trim: true,
        minlength: 2,
        maxlength: 100
    },

    email: {
        type: String,
        required: [true, 'El correo es obligatorio'],
        unique: true,
        lowercase: true,
        trim: true
    },

    password: {
        type: String,
        required: [true, 'La contraseña es obligatoria'],
        minlength: 8,
        select: false
    },

    phone: {
        type: String,
        trim: true,
        default: ''
    },

    role: {
        type: String,
        enum: Object.values(USER_ROLES),
        default: USER_ROLES.CLIENT
    },

    status: {
        type: String,
        enum: Object.values(USER_STATUS),
        default: USER_STATUS.INACTIVE
    },

    emailVerified: {
        type: Boolean,
        default: false
    },

    profileImage: {
        type: String,
        default: ''
    }

}, {
    timestamps: true
});

// Encriptar la contraseña antes de guardar
userSchema.pre('save', async function () {
    if (!this.isModified('password')) return;

    this.password = await bcrypt.hash(this.password, 12);
});

// Comparar contraseña ingresada con la almacenada
userSchema.methods.comparePassword = async function (password) {
    return bcrypt.compare(password, this.password);
};

const User = mongoose.model('User', userSchema);

module.exports = User;
