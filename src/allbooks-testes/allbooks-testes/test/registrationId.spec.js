const fs = require('fs');
const jsonServer = require('json-server');
const bodyParser = require('body-parser');

jest.mock('../../../config/database', () => ({ userDB: { usuarios: [] } }));
const publicRoutes = require('../../../routes/publicRoutes');

describe('Identificador de novos usuários', () => {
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

    afterEach(() => jest.restoreAllMocks());
    afterAll(async () => {
        await new Promise(resolve => server.close(resolve));
    });

    it.each([
        [[], 1],
        [[{ id: 9 }, { id: 2 }, { id: 8 }], 10],
        [[{ id: 2 }, { id: 9 }], 10]
    ])('gera um ID acima de todos os existentes em %p', async (usuarios, expectedId) => {
        jest.spyOn(fs, 'readFile').mockImplementation((file, callback) => {
            callback(null, Buffer.from(JSON.stringify({ usuarios })));
        });
        const writeFile = jest.spyOn(fs, 'writeFile').mockImplementation((file, data, callback) => {
            callback(null);
        });
        const response = await fetch(baseUrl + '/public/registrar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'novo@example.com', senha: '123456' })
        });
        expect(response.status).toBe(200);
        await response.json();
        expect(writeFile).toHaveBeenCalledTimes(1);
        const saved = JSON.parse(writeFile.mock.calls[0][1]);
        expect(saved.usuarios.at(-1).id).toBe(expectedId);
        expect(new Set(saved.usuarios.map(user => user.id)).size).toBe(saved.usuarios.length);
    });
});
