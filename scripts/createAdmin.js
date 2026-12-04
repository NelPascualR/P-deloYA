require('dotenv').config();

const readline = require('readline');
const mongoose = require('mongoose');

const connectDB = require('../config/database');
const User = require('../models/User');
const { USER_ROLES, USER_STATUS } = require('../utils/constants');

function ask(question) {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });

    return new Promise(resolve => {
        rl.question(question, answer => {
            rl.close();
            resolve(answer.trim());
        });
    });
}

async function createAdmin() {
    try {
        await connectDB();

        console.log('\n=== CREAR ADMINISTRADOR DE PÍDELOYA ===\n');

        const name = await ask('Nombre del administrador: ');
        const email = (await ask('Correo electrónico: ')).toLowerCase();

        if (!name || !email) {
            throw new Error('El nombre y el correo son obligatorios.');
        }

        if (await User.findOne({ email })) {
            throw new Error('Ya existe un usuario con ese correo.');
        }

        const password = await ask('Contraseña (mínimo 8 caracteres): ');

        if (password.length < 8) {
            throw new Error('La contraseña debe tener al menos 8 caracteres.');
        }

        const confirmation = await ask('Confirma la contraseña: ');

        if (password !== confirmation) {
            throw new Error('Las contraseñas no coinciden.');
        }

        const admin = new User({
            name,
            email,
            password,
            role: USER_ROLES.ADMIN,
            status: USER_STATUS.ACTIVE,
            emailVerified: true
        });

        await admin.save();

        console.log('\nADMINISTRADOR CREADO CORRECTAMENTE');
        console.log('Nombre:', admin.name);
        console.log('Correo:', admin.email);
        console.log('Rol:', admin.role);
        console.log('Estado:', admin.status);

    } catch (error) {
        console.error('\nERROR:', error.message);
    } finally {
        await mongoose.disconnect();
    }
}

createAdmin();
