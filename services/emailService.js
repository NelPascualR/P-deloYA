
const nodemailer = require('nodemailer');

const createTransporter = () => {
    if (
        !process.env.MAIL_HOST ||
        !process.env.MAIL_USER ||
        !process.env.MAIL_PASSWORD
    ) {
        throw new Error(
            'Falta configurar el servicio de correo en el archivo .env'
        );
    }

    return nodemailer.createTransport({
        host: process.env.MAIL_HOST,
        port: Number(process.env.MAIL_PORT) || 587,
        secure: Number(process.env.MAIL_PORT) === 465,

        auth: {
            user: process.env.MAIL_USER,
            pass: process.env.MAIL_PASSWORD
        }
    });
};

const sendEmail = async ({ to, subject, html }) => {
    const transporter = createTransporter();

    const result = await transporter.sendMail({
        from: process.env.MAIL_FROM || process.env.MAIL_USER,
        to,
        subject,
        html
    });

    return result;
};

module.exports = {
    sendEmail
};
