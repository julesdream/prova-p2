jest.mock('../../src/config/prisma', () => require('../helpers/prismaMock'));

const request = require('supertest');
const jwt = require('jsonwebtoken');
const prisma = require('../../src/config/prisma');
const app = require('../../src/app');
const { hashPassword } = require('../../src/utils/password');

describe('POST /auth/login (integração)', () => {
  let adminHash;

  beforeAll(async () => {
    adminHash = await hashPassword('123456');
  });

  beforeEach(() => jest.resetAllMocks());

  it('200: devolve um token JWT com payload { email, role }', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 1,
      email: 'admin@ifrs.edu.br',
      password: adminHash,
      role: 'admin',
    });

    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'admin@ifrs.edu.br', password: '123456' });

    expect(res.status).toBe(200);
    const payload = jwt.verify(res.body.token, process.env.JWT_SECRET);
    expect(payload).toMatchObject({ email: 'admin@ifrs.edu.br', role: 'admin' });
    expect(res.body).not.toHaveProperty('password');
  });

  it('401: senha incorreta', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 1,
      email: 'admin@ifrs.edu.br',
      password: adminHash,
      role: 'admin',
    });

    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'admin@ifrs.edu.br', password: 'errada' });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ message: 'Credenciais inválidas' });
  });

  it('401: usuário inexistente', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'ninguem@ifrs.edu.br', password: '123456' });

    expect(res.status).toBe(401);
  });

  it('400: corpo sem email e password', async () => {
    const res = await request(app).post('/auth/login').send({});

    expect(res.status).toBe(400);
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });
});

describe('POST /auth/register (integração)', () => {
  beforeEach(() => jest.resetAllMocks());

  it('201: cria usuário comum e não devolve a senha', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue({ id: 3, email: 'novo@ifrs.edu.br', role: 'user' });

    const res = await request(app)
      .post('/auth/register')
      .send({ email: 'novo@ifrs.edu.br', password: 'senha123' });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: 3, email: 'novo@ifrs.edu.br', role: 'user' });
    const saved = prisma.user.create.mock.calls[0][0].data;
    expect(saved.role).toBe('user');
    expect(saved.password).not.toBe('senha123');
  });

  it('409: e-mail já cadastrado', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 1, email: 'novo@ifrs.edu.br' });

    const res = await request(app)
      .post('/auth/register')
      .send({ email: 'novo@ifrs.edu.br', password: 'senha123' });

    expect(res.status).toBe(409);
  });

  it('400: senha curta ou e-mail inválido', async () => {
    const shortPassword = await request(app)
      .post('/auth/register')
      .send({ email: 'a@a.com', password: '123' });
    const invalidEmail = await request(app)
      .post('/auth/register')
      .send({ email: 'invalido', password: 'senha123' });

    expect(shortPassword.status).toBe(400);
    expect(invalidEmail.status).toBe(400);
  });
});
