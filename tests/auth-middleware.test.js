const { test } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

// Clave exclusiva para las pruebas. No utiliza la clave real del proyecto.
process.env.JWT_SECRET = 'clave-exclusiva-para-pruebas-automatizadas';

const { authenticate, authorize } = require('../middlewares/auth');

const createResponse = () => {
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

    return res;
};

const createToken = (payload, options = {}) => {
    return jwt.sign(payload, process.env.JWT_SECRET, options);
};

test('Rechaza una solicitud sin token', () => {
    const req = { headers: {} };
    const res = createResponse();
    let nextCalled = false;

    authenticate(req, res, () => {
        nextCalled = true;
    });

    assert.equal(res.statusCode, 401);
    assert.equal(res.body.success, false);
    assert.equal(nextCalled, false);
});

test('Rechaza un encabezado de autorización incorrecto', () => {
    const req = {
        headers: { authorization: 'Basic token-falso' }
    };
    const res = createResponse();

    authenticate(req, res, () => {
        assert.fail('No debe permitir el acceso');
    });

    assert.equal(res.statusCode, 401);
});

test('Rechaza un token inválido', () => {
    const req = {
        headers: { authorization: 'Bearer token-invalido' }
    };
    const res = createResponse();

    authenticate(req, res, () => {
        assert.fail('No debe permitir el acceso');
    });

    assert.equal(res.statusCode, 401);
});

test('Rechaza un token vencido', () => {
    const token = createToken(
        { id: 'usuario-1', role: 'Client' },
        { expiresIn: '-1s' }
    );

    const req = {
        headers: { authorization: `Bearer ${token}` }
    };
    const res = createResponse();

    authenticate(req, res, () => {
        assert.fail('No debe permitir el acceso');
    });

    assert.equal(res.statusCode, 401);
});

test('Acepta un token válido', () => {
    const token = createToken({
        id: 'usuario-1',
        role: 'Client'
    });

    const req = {
        headers: { authorization: `Bearer ${token}` }
    };
    const res = createResponse();
    let nextCalled = false;

    authenticate(req, res, () => {
        nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(req.user.id, 'usuario-1');
    assert.equal(req.user.role, 'Client');
});

test('Rechaza el acceso cuando no existe usuario autenticado', () => {
    const req = {};
    const res = createResponse();

    authorize('Admin')(req, res, () => {
        assert.fail('No debe permitir el acceso');
    });

    assert.equal(res.statusCode, 401);
});

test('Rechaza un usuario con rol no autorizado', () => {
    const req = {
        user: { id: 'usuario-1', role: 'Client' }
    };
    const res = createResponse();

    authorize('Admin')(req, res, () => {
        assert.fail('No debe permitir el acceso');
    });

    assert.equal(res.statusCode, 403);
});

test('Permite el acceso cuando el rol está autorizado', () => {
    const req = {
        user: { id: 'usuario-2', role: 'Commerce' }
    };
    const res = createResponse();
    let nextCalled = false;

    authorize('Commerce')(req, res, () => {
        nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(res.statusCode, 200);
});

test('Permite cualquiera de los roles autorizados', () => {
    const req = {
        user: { id: 'usuario-3', role: 'Delivery' }
    };
    const res = createResponse();
    let nextCalled = false;

    authorize('Admin', 'Delivery', 'Commerce')(req, res, () => {
        nextCalled = true;
    });

    assert.equal(nextCalled, true);
});
