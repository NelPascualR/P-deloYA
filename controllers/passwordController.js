
const User = require('../models/User');
const VerificationToken = require('../models/VerificationToken');

const {
    generateToken,
    hashToken,
    getExpirationDate
} = require('../services/tokenService');

const { sendEmail } = require('../services/emailService');

// Solicitar recuperación de contraseña
const forgotPassword = async (req, res, next) => {
    try {
        const { email } = req.body;

        const user = await User.findOne({ email });

        if (user && user.emailVerified && user.status === 'Active') {
            await VerificationToken.deleteMany({
                user: user._id,
                type: 'PasswordReset'
            });

            const resetToken = generateToken();

            await VerificationToken.create({
                user: user._id,
                tokenHash: hashToken(resetToken),
                type: 'PasswordReset',
                expiresAt: getExpirationDate(15)
            });

            const resetUrl =
                `${process.env.APP_URL}/reset-password?token=${resetToken}`;

            await sendEmail({
                to: user.email,
                subject: 'Recuperación de contraseña - PídeloYA',
                html: `
                    <h2>Recuperación de contraseña</h2>
                    <p>Recibimos una solicitud para cambiar tu contraseña.</p>
                    <a href="${resetUrl}">Restablecer mi contraseña</a>
                    <p>Este enlace vence en 15 minutos.</p>
                    <p>Si no solicitaste este cambio, ignora este correo.</p>
                `
            });
        }

        res.json({
            success: true,
            message: 'Si el correo está registrado, recibirás instrucciones para recuperar tu contraseña.'
        });

    } catch (error) {
        next(error);
    }
};

// Restablecer contraseña
const resetPassword = async (req, res, next) => {
    try {
        const { token, password } = req.body;

        if (!token || !password) {
            return res.status(400).json({
                success: false,
                message: 'El token y la nueva contraseña son obligatorios'
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'La contraseña debe tener al menos 8 caracteres'
            });
        }

        const tokenHash = hashToken(token);

        const verification = await VerificationToken.findOne({
            tokenHash,
            type: 'PasswordReset',
            expiresAt: { $gt: new Date() }
        });

        if (!verification) {
            return res.status(400).json({
                success: false,
                message: 'El enlace es inválido o ha vencido'
            });
        }

        const user = await User.findById(verification.user);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró el usuario'
            });
        }

        user.password = password;
        await user.save();

        await VerificationToken.deleteMany({
            user: user._id,
            type: 'PasswordReset'
        });

        res.json({
            success: true,
            message: 'Tu contraseña ha sido restablecida correctamente.'
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    forgotPassword,
    resetPassword
};
