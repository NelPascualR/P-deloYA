
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const User = require('../models/User');
const jwtConfig = require('../config/jwt');

const {
    generateToken,
    hashToken,
    getExpirationDate
} = require('../services/tokenService');

const VerificationToken = require('../models/VerificationToken');
const { sendEmail } = require('../services/emailService');

// Registrar un nuevo cliente
const register = async (req, res, next) => {
    try {
        const { name, email, password } = req.body;

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: 'Este correo electrónico ya está registrado'
            });
        }

        const user = await User.create({
            name,
            email: normalizedEmail,
            password,
            role: 'Client',
            status: 'Inactive',
            emailVerified: false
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

        try {
            await sendEmail({
                to: user.email,
                subject: 'Verifica tu cuenta de PídeloYA',
                html: `
                    <h2>¡Bienvenido a PídeloYA!</h2>
                    <p>Para activar tu cuenta, haz clic en el siguiente enlace:</p>
                    <a href="${verificationUrl}">Verificar mi correo</a>
                    <p>Este enlace vence en 30 minutos.</p>
                `
            });
        } catch (emailError) {
            await VerificationToken.deleteMany({ user: user._id });
            await User.deleteOne({ _id: user._id });
            throw emailError;
        }

        return res.status(201).json({
            success: true,
            message: 'Registro realizado. Revisa tu correo para activar tu cuenta.'
        });

    } catch (error) {
        next(error);
    }
};

// Iniciar sesión
const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Debes introducir tu correo y contraseña'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const user = await User.findOne({
            email: normalizedEmail
        }).select('+password');

        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({
                success: false,
                message: 'Correo o contraseña incorrectos'
            });
        }

        if (!user.emailVerified || user.status !== 'Active') {
            return res.status(403).json({
                success: false,
                message: 'Debes verificar tu correo y tener la cuenta activa'
            });
        }

        const token = jwt.sign(
            {
                id: user._id,
                role: user.role,
                email: user.email
            },
            jwtConfig.secret,
            {
                expiresIn: jwtConfig.expiresIn
            }
        );

        return res.json({
            success: true,
            message: 'Inicio de sesión exitoso',
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        next(error);
    }
};

// Verificar correo electrónico
const verifyEmail = async (req, res, next) => {
    try {
        const { token } = req.query;

        if (!token) {
            return res.status(400).send(
                'El token de verificación es obligatorio.'
            );
        }

        const tokenHash = hashToken(token);

        const verification = await VerificationToken.findOne({
            tokenHash,
            type: 'EmailVerification',
            expiresAt: { $gt: new Date() }
        });

        if (!verification) {
            return res.status(400).send(
                'El enlace de verificación es inválido o ha vencido.'
            );
        }

        const user = await User.findById(verification.user);

        if (!user) {
            return res.status(404).send(
                'No se encontró el usuario.'
            );
        }

        user.emailVerified = true;
        user.status = 'Active';

        await user.save();

        await VerificationToken.deleteMany({
            user: user._id
        });

        return res.render('auth/email-verified', {
            layout: false
        });

    } catch (error) {
        next(error);
    }
};

// Cerrar sesión
const logout = (req, res) => {
    return res.json({
        success: true,
        message: 'Sesión cerrada correctamente. Elimina el token del cliente.'
    });
};

module.exports = {
    register,
    login,
    verifyEmail,
    logout
};
