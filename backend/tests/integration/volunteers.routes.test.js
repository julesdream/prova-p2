jest.mock('../../src/config/prisma', () => require('../helpers/prismaMock'));

const request = require('supertest');
const prisma = require('../../src/config/prisma');
const app = require('../../src/app');
const { volunteerRecord, uniqueViolation } = require('../helpers/fixtures');
const { adminToken, userToken, bearer } = require('../helpers/tokens');

const asAdmin = (req) => req.set('Authorization', bearer(adminToken()));
const asUser = (req) => req.set('Authorization', bearer(userToken()));

const validBody = { name: 'Diego Alves', email: 'diego@email.com', phone: '54999990004' };

describe('/volunteers (integração)', () => {
  beforeEach(() => jest.resetAllMocks());

  describe('GET /volunteers', () => {
    it('401: sem token', async () => {
      const res = await request(app).get('/volunteers');

      expect(res.status).toBe(401);
    });

    it('200: lista os voluntários', async () => {
      prisma.volunteer.findMany.mockResolvedValue([volunteerRecord()]);

      const res = await asUser(request(app).get('/volunteers'));

      expect(res.status).toBe(200);
      expect(res.body).toEqual([volunteerRecord()]);
    });
  });

  describe('GET /volunteers/:id', () => {
    it('200: devolve o voluntário', async () => {
      prisma.volunteer.findUnique.mockResolvedValue(volunteerRecord());

      const res = await asUser(request(app).get('/volunteers/1'));

      expect(res.status).toBe(200);
      expect(res.body.name).toBe('Ana Souza');
    });

    it('404: voluntário inexistente', async () => {
      prisma.volunteer.findUnique.mockResolvedValue(null);

      const res = await asUser(request(app).get('/volunteers/999'));

      expect(res.status).toBe(404);
    });
  });

  describe('POST /volunteers', () => {
    it('201: admin cria o voluntário', async () => {
      prisma.volunteer.create.mockResolvedValue({ id: 4, ...validBody });

      const res = await asAdmin(request(app).post('/volunteers')).send(validBody);

      expect(res.status).toBe(201);
      expect(res.body).toEqual({ id: 4, ...validBody });
    });

    it('403: usuário comum não pode criar', async () => {
      const res = await asUser(request(app).post('/volunteers')).send(validBody);

      expect(res.status).toBe(403);
      expect(prisma.volunteer.create).not.toHaveBeenCalled();
    });

    it('400: e-mail inválido', async () => {
      const res = await asAdmin(request(app).post('/volunteers')).send({
        name: 'X',
        email: 'ruim',
      });

      expect(res.status).toBe(400);
    });

    it('409: e-mail já cadastrado (violação de chave única do Prisma)', async () => {
      prisma.volunteer.create.mockRejectedValue(uniqueViolation());

      const res = await asAdmin(request(app).post('/volunteers')).send(validBody);

      expect(res.status).toBe(409);
      expect(res.body).toEqual({ message: 'Registro já existe' });
    });
  });

  describe('PUT /volunteers/:id', () => {
    it('200: admin atualiza o voluntário', async () => {
      prisma.volunteer.findUnique.mockResolvedValue(volunteerRecord());
      prisma.volunteer.update.mockResolvedValue({ id: 1, ...validBody });

      const res = await asAdmin(request(app).put('/volunteers/1')).send(validBody);

      expect(res.status).toBe(200);
      expect(res.body.name).toBe('Diego Alves');
    });

    it('404: voluntário inexistente', async () => {
      prisma.volunteer.findUnique.mockResolvedValue(null);

      const res = await asAdmin(request(app).put('/volunteers/99')).send(validBody);

      expect(res.status).toBe(404);
    });

    it('403: usuário comum', async () => {
      const res = await asUser(request(app).put('/volunteers/1')).send(validBody);

      expect(res.status).toBe(403);
    });
  });

  describe('DELETE /volunteers/:id', () => {
    it('204: admin exclui o voluntário', async () => {
      prisma.volunteer.findUnique.mockResolvedValue(volunteerRecord());
      prisma.volunteer.deleteMany.mockResolvedValue({ count: 1 });

      const res = await asAdmin(request(app).delete('/volunteers/1'));

      expect(res.status).toBe(204);
    });

    it('404: voluntário inexistente', async () => {
      prisma.volunteer.findUnique.mockResolvedValue(null);

      const res = await asAdmin(request(app).delete('/volunteers/99'));

      expect(res.status).toBe(404);
    });

    it('403: usuário comum', async () => {
      const res = await asUser(request(app).delete('/volunteers/1'));

      expect(res.status).toBe(403);
    });
  });
});
