jest.mock('../../src/config/prisma', () => require('../helpers/prismaMock'));

const request = require('supertest');
const app = require('../../src/app');

describe('app (integração)', () => {
  it('GET / responde 200 com o link da documentação', async () => {
    const res = await request(app).get('/');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: 'API de Voluntariado IFRS', docs: '/docs' });
  });

  it('GET /docs/ serve a interface do Swagger', async () => {
    const res = await request(app).get('/docs/');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/html');
    expect(res.text).toContain('Swagger UI');
  });

  it('rota inexistente responde 404 em JSON', async () => {
    const res = await request(app).get('/rota-que-nao-existe');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: 'Rota GET /rota-que-nao-existe não encontrada' });
  });

  it('JSON malformado no corpo responde 400', async () => {
    const res = await request(app)
      .post('/auth/login')
      .set('Content-Type', 'application/json')
      .send('{json quebrado');

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('JSON inválido no corpo da requisição');
  });
});
