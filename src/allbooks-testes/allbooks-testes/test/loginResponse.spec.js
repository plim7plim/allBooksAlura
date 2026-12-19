const jsonServer = require('json-server');
const bodyParser = require('body-parser');

jest.mock('../../../config/database', () => ({
    userDB: {
        usuarios: [
            { id: 1, email: 'numero@example.com', senha: 123456, nome: 'Número' },
            { id: 2, email: 'texto@example.com', senha: '123456', nome: 'Texto' }
        ]
    }
}));

const publicRoutes = require('../../../routes/publicRoutes');

describe('Dados do usuário na resposta de login', () => {
    let server;
    let baseUrl;

    beforeAll(async () => {
        const app = jsonServer.create();
        app.use(bodyParser.json());
        app.use('/public', publicRoutes);
        await new Promise(resolve => {
            server = app.listen(0, '127.0.0.1', resolve);
        });
        baseUrl = 'http://127.0.0.1:' + server.address().port;
    });

    afterAll(async () => {
        await new Promise(resolve => server.close(resolve));
    });

    it.each([
        ['numero@example.com', '123456', 1, 'Número'],
        ['texto@example.com', 123456, 2, 'Texto']
    ])('retorna o usuário autenticado de %s', async (email, senha, id, nome) => {
        const response = await fetch(baseUrl + '/public/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, senha })
        });
        expect(response.status).toBe(200);
        const result = await response.json();
        expect(result.user).toEqual({ id, email, nome });
        expect(result.access_token).toEqual(expect.any(String));
    });

    it('rejeita uma senha incorreta', async () => {
        const response = await fetch(baseUrl + '/public/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'numero@example.com', senha: '654321' })
        });
        expect(response.status).toBe(401);
        const result = await response.json();
        expect(result.user).toBeUndefined();
        expect(result.access_token).toBeUndefined();
    });
});
