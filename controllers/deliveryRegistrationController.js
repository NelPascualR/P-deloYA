
const User = require('../models/User');
const DeliveryProfile = require('../models/DeliveryProfile');
const VerificationToken = require('../models/VerificationToken');

const {
    generateToken,
    hashToken,
    getExpirationDate
} = require('../services/tokenService');

const { sendEmail } = require('../services/emailService');

const registerDelivery = async (req, res, next) => {
    let user = null;

    try {
        const {
            name,
            email,
            password,
            confirmPassword,
            phone,
            vehicleType,
            vehicleDescription
        } = req.body;

        const normalizedEmail = String(email || '').trim().toLowerCase();

        const allowedVehicles = [
            'Motorcycle',
            'Bicycle',
            'Car',
            'Other'
        ];

        if (!name || name.trim().length < 2 || name.trim().length > 100) {
            return res.status(400).json({
                success: false,
                message: 'El nombre debe tener entre 2 y 100 caracteres.'
            });
        }

        if (!normalizedEmail ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: 'Introduce un correo electrónico válido.'
            });
        }

        if (!password || password.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'La contraseña debe tener al menos 8 caracteres.'
            });
        }

        if (password !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: 'Las contraseñas no coinciden.'
            });
        }

        if (!allowedVehicles.includes(vehicleType)) {
            return res.status(400).json({
                success: false,
                message: 'Selecciona un tipo de vehículo válido.'
            });
        }

        if (vehicleDescription && vehicleDescription.length > 200) {
            return res.status(400).json({
                success: false,
                message: 'La descripción del vehículo no puede superar 200 caracteres.'
            });
        }

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: 'Este correo electrónico ya está registrado.'
            });
        }

        user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password,
            phone: String(phone || '').trim(),
            role: 'Delivery',
            status: 'Inactive',
            emailVerified: false
        });

        await DeliveryProfile.create({
            user: user._id,
            isAvailable: false,
            vehicleType,
            vehicleDescription: String(vehicleDescription || '').trim()
        });

        const verificationToken = generateToken();

        await VerificationToken.create({
            user: user._id,
            tokenHash: hashToken(verificationToken),
            type: 'EmailVerification',
            expiresAt: getExpirationDate(30)
        });

        const appUrl = (
            process.env.APP_URL || 'http://localhost:3000'
        ).replace(/\/$/, '');

        const verificationUrl =
            `${appUrl}/api/auth/verify-email?token=${verificationToken}`;

        await sendEmail({
            to: user.email,
            subject: 'Verifica tu cuenta de repartidor de PídeloYA',
            html: `
                <h2>¡Bienvenido a PídeloYA!</h2>
                <p>Tu registro como repartidor se realizó correctamente.</p>
                <p>Para activar tu cuenta, haz clic en el siguiente enlace:</p>
                <a href="${verificationUrl}">Verificar mi correo</a>
                <p>Este enlace vence en 30 minutos.</p>
            `
        });

        return res.status(201).json({
            success: true,
            message: 'Registro realizado. Revisa tu correo para verificar tu cuenta.'
        });

    } catch (error) {
        if (user) {
            await VerificationToken.deleteMany({ user: user._id });
            await DeliveryProfile.deleteOne({ user: user._id });
            await User.deleteOne({ _id: user._id });
        }

        next(error);
    }
};

module.exports = {
    registerDelivery
};
