jest.mock('../../src/config/prisma', () => require('../helpers/prismaMock'));

const request = require('supertest');
const prisma = require('../../src/config/prisma');
const app = require('../../src/app');
const {
  eventRecord,
  volunteerRecord,
  validEventBody,
  uniqueViolation,
} = require('../helpers/fixtures');
const { adminToken, userToken, bearer } = require('../helpers/tokens');

const asAdmin = (req) => req.set('Authorization', bearer(adminToken()));
const asUser = (req) => req.set('Authorization', bearer(userToken()));

describe('/events (integração)', () => {
  beforeEach(() => jest.resetAllMocks());

  describe('GET /events', () => {
    it('401: sem token', async () => {
      const res = await request(app).get('/events');

      expect(res.status).toBe(401);
    });

    it('200: lista eventos com data "AAAA-MM-DD" e total de inscritos', async () => {
      prisma.event.findMany.mockResolvedValue([eventRecord(), eventRecord({ id: 2 })]);

      const res = await asUser(request(app).get('/events'));

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
      expect(res.body[0]).toMatchObject({ id: 1, event_date: '2027-03-10', enrolled: 1 });
      expect(res.body[0]).not.toHaveProperty('_count');
    });
  });

  describe('GET /events/:id', () => {
    it('200: devolve o evento', async () => {
      prisma.event.findUnique.mockResolvedValue(eventRecord());

      const res = await asUser(request(app).get('/events/1'));

      expect(res.status).toBe(200);
      expect(res.body.title).toBe('Campanha de Doação de Sangue');
    });

    it('404: evento inexistente', async () => {
      prisma.event.findUnique.mockResolvedValue(null);

      const res = await asUser(request(app).get('/events/999'));

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ message: 'Evento não encontrado' });
    });

    it('400: id que não é número', async () => {
      const res = await asUser(request(app).get('/events/abc'));

      expect(res.status).toBe(400);
      expect(prisma.event.findUnique).not.toHaveBeenCalled();
    });
  });

  describe('POST /events', () => {
    it('201: admin cria o evento', async () => {
      prisma.event.create.mockResolvedValue(
        eventRecord({ id: 4, title: 'Mutirão Ambiental', _count: { volunteers: 0 } }),
      );

      const res = await asAdmin(request(app).post('/events')).send(validEventBody());

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ id: 4, title: 'Mutirão Ambiental', enrolled: 0 });
      expect(prisma.event.create.mock.calls[0][0].data.event_date).toBeInstanceOf(Date);
    });

    it('401: sem token', async () => {
      const res = await request(app).post('/events').send(validEventBody());

      expect(res.status).toBe(401);
    });

    it('403: usuário comum não pode criar', async () => {
      const res = await asUser(request(app).post('/events')).send(validEventBody());

      expect(res.status).toBe(403);
      expect(prisma.event.create).not.toHaveBeenCalled();
    });

    it('400: dados obrigatórios ausentes', async () => {
      const res = await asAdmin(request(app).post('/events')).send({ description: 'sem título' });

      expect(res.status).toBe(400);
      expect(prisma.event.create).not.toHaveBeenCalled();
    });

    it('400: data em formato inválido', async () => {
      const res = await asAdmin(request(app).post('/events')).send(
        validEventBody({ event_date: '31/12/2027' }),
      );

      expect(res.status).toBe(400);
    });

    it('400: max_volunteers menor que 1', async () => {
      const res = await asAdmin(request(app).post('/events')).send(
        validEventBody({ max_volunteers: 0 }),
      );

      expect(res.status).toBe(400);
    });
  });

  describe('PUT /events/:id', () => {
    it('200: admin atualiza o evento', async () => {
      prisma.event.findUnique.mockResolvedValue(eventRecord());
      prisma.event.update.mockResolvedValue(eventRecord({ title: 'Mutirão Ambiental' }));

      const res = await asAdmin(request(app).put('/events/1')).send(validEventBody());

      expect(res.status).toBe(200);
      expect(res.body.title).toBe('Mutirão Ambiental');
    });

    it('409: limite de vagas menor que o total de inscritos', async () => {
      prisma.event.findUnique.mockResolvedValue(eventRecord({ _count: { volunteers: 5 } }));

      const res = await asAdmin(request(app).put('/events/1')).send(
        validEventBody({ max_volunteers: 2 }),
      );

      expect(res.status).toBe(409);
      expect(prisma.event.update).not.toHaveBeenCalled();
    });

    it('404: evento inexistente', async () => {
      prisma.event.findUnique.mockResolvedValue(null);

      const res = await asAdmin(request(app).put('/events/99')).send(validEventBody());

      expect(res.status).toBe(404);
    });

    it('403: usuário comum', async () => {
      const res = await asUser(request(app).put('/events/1')).send(validEventBody());

      expect(res.status).toBe(403);
    });
  });

  describe('DELETE /events/:id', () => {
    it('204: admin exclui o evento', async () => {
      prisma.event.findUnique.mockResolvedValue(eventRecord());
      prisma.event.deleteMany.mockResolvedValue({ count: 1 });

      const res = await asAdmin(request(app).delete('/events/1'));

      expect(res.status).toBe(204);
      expect(prisma.event.deleteMany).toHaveBeenCalledWith({ where: { id: 1 } });
    });

    it('404: evento inexistente', async () => {
      prisma.event.findUnique.mockResolvedValue(null);

      const res = await asAdmin(request(app).delete('/events/99'));

      expect(res.status).toBe(404);
    });

    it('403: usuário comum', async () => {
      const res = await asUser(request(app).delete('/events/1'));

      expect(res.status).toBe(403);
      expect(prisma.event.deleteMany).not.toHaveBeenCalled();
    });
  });

  describe('GET /events/:id/volunteers', () => {
    it('200: lista os inscritos', async () => {
      prisma.event.findUnique.mockResolvedValue(eventRecord());
      prisma.volunteer.findMany.mockResolvedValue([volunteerRecord()]);

      const res = await asUser(request(app).get('/events/1/volunteers'));

      expect(res.status).toBe(200);
      expect(res.body).toEqual([volunteerRecord()]);
    });

    it('404: evento inexistente', async () => {
      prisma.event.findUnique.mockResolvedValue(null);

      const res = await asUser(request(app).get('/events/99/volunteers'));

      expect(res.status).toBe(404);
    });
  });

  describe('POST /events/:id/volunteers (regra de vagas)', () => {
    it('201: inscreve o voluntário quando há vagas', async () => {
      prisma.event.findUnique.mockResolvedValue(eventRecord({ _count: { volunteers: 1 } }));
      prisma.volunteer.findUnique.mockResolvedValue(volunteerRecord({ id: 2 }));
      prisma.eventVolunteer.create.mockResolvedValue({});

      const res = await asUser(request(app).post('/events/1/volunteers')).send({ volunteer_id: 2 });

      expect(res.status).toBe(201);
      expect(prisma.eventVolunteer.create).toHaveBeenCalledWith({
        data: { event_id: 1, volunteer_id: 2 },
      });
    });

    it('409: evento lotado', async () => {
      prisma.event.findUnique.mockResolvedValue(
        eventRecord({ max_volunteers: 3, _count: { volunteers: 3 } }),
      );
      prisma.volunteer.findUnique.mockResolvedValue(volunteerRecord({ id: 2 }));

      const res = await asUser(request(app).post('/events/1/volunteers')).send({ volunteer_id: 2 });

      expect(res.status).toBe(409);
      expect(res.body).toEqual({ message: 'Evento lotado' });
      expect(prisma.eventVolunteer.create).not.toHaveBeenCalled();
    });

    it('409: voluntário já inscrito (violação de chave única do Prisma)', async () => {
      prisma.event.findUnique.mockResolvedValue(eventRecord());
      prisma.volunteer.findUnique.mockResolvedValue(volunteerRecord());
      prisma.eventVolunteer.create.mockRejectedValue(uniqueViolation());

      const res = await asUser(request(app).post('/events/1/volunteers')).send({ volunteer_id: 1 });

      expect(res.status).toBe(409);
      expect(res.body.message).toBe('Voluntário já inscrito neste evento');
    });

    it('404: voluntário inexistente', async () => {
      prisma.event.findUnique.mockResolvedValue(eventRecord());
      prisma.volunteer.findUnique.mockResolvedValue(null);

      const res = await asUser(request(app).post('/events/1/volunteers')).send({
        volunteer_id: 999,
      });

      expect(res.status).toBe(404);
    });

    it('400: volunteer_id ausente ou inválido', async () => {
      const missing = await asUser(request(app).post('/events/1/volunteers')).send({});
      const invalid = await asUser(request(app).post('/events/1/volunteers')).send({
        volunteer_id: 'x',
      });

      expect(missing.status).toBe(400);
      expect(invalid.status).toBe(400);
    });

    it('401: sem token', async () => {
      const res = await request(app).post('/events/1/volunteers').send({ volunteer_id: 2 });

      expect(res.status).toBe(401);
    });
  });

  describe('DELETE /events/:id/volunteers/:volunteerId', () => {
    it('204: admin cancela a inscrição', async () => {
      prisma.event.findUnique.mockResolvedValue(eventRecord());
      prisma.eventVolunteer.deleteMany.mockResolvedValue({ count: 1 });

      const res = await asAdmin(request(app).delete('/events/1/volunteers/2'));

      expect(res.status).toBe(204);
    });

    it('404: inscrição inexistente', async () => {
      prisma.event.findUnique.mockResolvedValue(eventRecord());
      prisma.eventVolunteer.deleteMany.mockResolvedValue({ count: 0 });

      const res = await asAdmin(request(app).delete('/events/1/volunteers/2'));

      expect(res.status).toBe(404);
    });

    it('403: usuário comum', async () => {
      const res = await asUser(request(app).delete('/events/1/volunteers/2'));

      expect(res.status).toBe(403);
    });
  });

  it('500: erro inesperado do banco vira resposta genérica, sem vazar detalhes', async () => {
    prisma.event.findMany.mockRejectedValue(new Error('ECONNREFUSED 127.0.0.1:3306'));

    const res = await asUser(request(app).get('/events'));

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ message: 'Erro interno do servidor' });
  });
});
