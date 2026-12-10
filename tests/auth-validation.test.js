const { test } = require('node:test');
const assert = require('node:assert/strict');

const {
    registerValidator,
    loginValidator
} = require('../validators/authValidator');

const validate = require('../middlewares/validate');

const executeValidation = async (validators, body) => {
    const req = { body };
    const res = {
        statusCode: 200,
        body: null,

        status(code) {
            this.statusCode = code;
            return this;
        },

        json(data) {
            this.body = data;
            return this;
        }
    };

    let nextCalled = false;

    await Promise.all(
        validators.map(validator => validator.run(req))
    );

    validate(req, res, () => {
        nextCalled = true;
    });

    return { req, res, nextCalled };
};

test('Acepta un registro con datos válidos', async () => {
    const result = await executeValidation(registerValidator, {
        name: 'Nel Pascual',
        email: 'nel@example.com',
        password: 'ClaveSegura123'
    });

    assert.equal(result.nextCalled, true);
    assert.equal(result.res.statusCode, 200);
});

test('Rechaza un registro sin nombre', async () => {
    const result = await executeValidation(registerValidator, {
        name: '',
        email: 'nel@example.com',
        password: 'ClaveSegura123'
    });

    assert.equal(result.nextCalled, false);
    assert.equal(result.res.statusCode, 400);
    assert.equal(result.res.body.success, false);
});

test('Rechaza un correo electrónico inválido', async () => {
    const result = await executeValidation(registerValidator, {
        name: 'Nel Pascual',
        email: 'correo-invalido',
        password: 'ClaveSegura123'
    });

    assert.equal(result.nextCalled, false);
    assert.equal(result.res.statusCode, 400);
});

test('Rechaza una contraseña menor de ocho caracteres', async () => {
    const result = await executeValidation(registerValidator, {
        name: 'Nel Pascual',
        email: 'nel@example.com',
        password: '1234567'
    });

    assert.equal(result.nextCalled, false);
    assert.equal(result.res.statusCode, 400);
});

test('Acepta un inicio de sesión con datos válidos', async () => {
    const result = await executeValidation(loginValidator, {
        email: 'nel@example.com',
        password: 'ClaveSegura123'
    });

    assert.equal(result.nextCalled, true);
    assert.equal(result.res.statusCode, 200);
});

test('Rechaza un inicio de sesión sin contraseña', async () => {
    const result = await executeValidation(loginValidator, {
        email: 'nel@example.com',
        password: ''
    });

    assert.equal(result.nextCalled, false);
    assert.equal(result.res.statusCode, 400);
});

test('Normaliza el correo electrónico a minúsculas', async () => {
    const result = await executeValidation(loginValidator, {
        email: 'NEL@EXAMPLE.COM',
        password: 'ClaveSegura123'
    });

    assert.equal(result.req.body.email, 'nel@example.com');
    assert.equal(result.nextCalled, true);
});
