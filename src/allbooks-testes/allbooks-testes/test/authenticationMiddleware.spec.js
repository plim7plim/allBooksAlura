const authenticationMiddleware = require('../../../middleware/authenticationMiddleware');
const { createToken } = require('../../../services/authService');

function authenticate(authorization) {
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    const next = jest.fn();
    authenticationMiddleware({ headers: { authorization } }, res, next);
    return { res, next };
}

describe('Cabeçalho de autenticação Bearer', () => {
    const token = createToken({ email: 'teste@example.com' });

    it.each(['Bearer ', 'bearer ', 'BEARER ', 'Bearer   '])(
        'aceita um token válido com o prefixo %p',
        prefix => {
            const { res, next } = authenticate(prefix + token);
            expect(next).toHaveBeenCalledTimes(1);
            expect(res.status).not.toHaveBeenCalled();
        }
    );

    it.each([
        undefined, null, [], {}, '', 'Bearer', 'Bearer ', 'Basic abc',
        'Bearer ' + token + ' extra', 'Bearer ' + token + ' ' + token,
        'Bearer inválido'
    ])('rejeita cabeçalho inválido %p', authorization => {
        const { res, next } = authenticate(authorization);
        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledTimes(1);
        expect(next).not.toHaveBeenCalled();
    });

    it('rejeita um token expirado', () => {
        const expired = createToken({ email: 'teste@example.com' }, -1);
        const { res, next } = authenticate('Bearer ' + expired);
        expect(res.status).toHaveBeenCalledWith(401);
        expect(next).not.toHaveBeenCalled();
    });
});
