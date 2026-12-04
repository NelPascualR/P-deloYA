
const mongoose = require('mongoose');

const verificationTokenSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    tokenHash: {
        type: String,
        required: true
    },

    type: {
        type: String,
        enum: ['EmailVerification', 'PasswordReset'],
        required: true
    },

    expiresAt: {
        type: Date,
        required: true
    }

}, {
    timestamps: true
});

// Eliminar automáticamente los tokens vencidos
verificationTokenSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

// Consultar tokens de un usuario según su propósito
verificationTokenSchema.index({
    user: 1,
    type: 1
});

const VerificationToken = mongoose.model(
    'VerificationToken',
    verificationTokenSchema
);

module.exports = VerificationToken;
