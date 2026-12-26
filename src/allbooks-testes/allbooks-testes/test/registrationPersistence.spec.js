const fs = require('fs');
const jsonServer = require('json-server');
const bodyParser = require('body-parser');

jest.mock('../../../config/database', () => ({ userDB: { usuarios: [] } }));
const { userDB } = require('../../../config/database');
const publicRoutes = require('../../../routes/publicRoutes');

describe('Persistência do cadastro', () => {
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

    beforeEach(() => {
        userDB.usuarios = [];
        jest.spyOn(fs, 'readFile').mockImplementation((file, callback) => {
            callback(null, Buffer.from('{"usuarios":[]}'));
        });
    });

    afterEach(() => jest.restoreAllMocks());
    afterAll(async () => {
        await new Promise(resolve => server.close(resolve));
    });

    async function post(route, body) {
        const response = await fetch(baseUrl + route, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        return { status: response.status, body: await response.json() };
    }

    const credentials = { email: 'novo@example.com', senha: '123456' };

    it('permite login e rejeita novo cadastro do mesmo e-mail após salvar', async () => {
        jest.spyOn(fs, 'writeFile').mockImplementation((file, data, callback) => {
            setImmediate(() => callback(null));
        });
        expect((await post('/public/registrar', credentials)).status).toBe(200);
        const login = await post('/public/login', credentials);
        expect(login.status).toBe(200);
        expect(login.body.user.email).toBe(credentials.email);
        expect((await post('/public/registrar', credentials)).status).toBe(401);
    });

    it('responde apenas após a confirmação da gravação', async () => {
        let completeWrite;
        let writeStarted;
        const started = new Promise(resolve => { writeStarted = resolve; });
        jest.spyOn(fs, 'writeFile').mockImplementation((file, data, callback) => {
            completeWrite = callback;
            writeStarted();
        });
        let completed = false;
        const pending = post('/public/registrar', credentials).then(result => {
            completed = true;
            return result;
        });
        await started;
        await new Promise(resolve => setImmediate(resolve));
        expect(completed).toBe(false);
        expect(userDB.usuarios).toEqual([]);
        completeWrite(null);
        expect((await pending).status).toBe(200);
    });

    it('retorna erro e preserva os usuários em memória quando a gravação falha', async () => {
        jest.spyOn(fs, 'writeFile').mockImplementation((file, data, callback) => {
            setImmediate(() => callback(new Error('Falha de gravação')));
        });
        const result = await post('/public/registrar', credentials);
        expect(result.status).toBe(401);
        expect(result.body.access_token).toBeUndefined();
        expect(userDB.usuarios).toEqual([]);
        expect((await post('/public/login', credentials)).status).toBe(401);
    });
});
