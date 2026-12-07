jest.mock('../../src/config/prisma', () => require('../helpers/prismaMock'));

const request = require('supertest');
const prisma = require('../../src/config/prisma');
const app = require('../../src/app');
const { eventRecord, volunteerRecord } = require('../helpers/fixtures');
const { adminToken, userToken, bearer, signToken } = require('../helpers/tokens');

describe('GET /dashboard (integração)', () => {
  beforeEach(() => jest.resetAllMocks());

  it('401: sem token', async () => {
    const res = await request(app).get('/dashboard');

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ message: 'Token não informado' });
  });

  it('401: token inválido', async () => {
    const res = await request(app).get('/dashboard').set('Authorization', 'Bearer token-falso');

    expect(res.status).toBe(401);
  });

  it('401: token expirado', async () => {
    const expired = signToken({ email: 'a@a.com', role: 'user' }, { expiresIn: -10 });

    const res = await request(app).get('/dashboard').set('Authorization', bearer(expired));

    expect(res.status).toBe(401);
  });

  it('200: qualquer usuário autenticado recebe o resumo', async () => {
    prisma.event.findMany.mockResolvedValue([eventRecord(), eventRecord({ id: 2 })]);
    prisma.volunteer.findMany.mockResolvedValue([volunteerRecord()]);

    const res = await request(app).get('/dashboard').set('Authorization', bearer(userToken()));

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      message: 'Bem-vindo, user@ifrs.edu.br',
      role: 'user',
      totalEvents: 2,
      totalVolunteers: 1,
    });
  });

  it('200: admin também acessa', async () => {
    prisma.event.findMany.mockResolvedValue([]);
    prisma.volunteer.findMany.mockResolvedValue([]);

    const res = await request(app).get('/dashboard').set('Authorization', bearer(adminToken()));

    expect(res.status).toBe(200);
    expect(res.body.role).toBe('admin');
  });
});
