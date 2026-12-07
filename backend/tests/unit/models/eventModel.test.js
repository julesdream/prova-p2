jest.mock('../../../src/config/prisma', () => require('../../helpers/prismaMock'));

const prisma = require('../../../src/config/prisma');
const eventModel = require('../../../src/models/eventModel');
const { eventRecord, validEventBody } = require('../../helpers/fixtures');

const INCLUDE_ENROLLED = { _count: { select: { volunteers: true } } };

describe('models/eventModel', () => {
  beforeEach(() => jest.resetAllMocks());

  describe('findAll', () => {
    it('converte a data para "AAAA-MM-DD" e _count para "enrolled"', async () => {
      prisma.event.findMany.mockResolvedValue([eventRecord()]);

      const events = await eventModel.findAll();

      expect(events).toEqual([
        {
          id: 1,
          title: 'Campanha de Doação de Sangue',
          description: 'Parceria com o hemocentro',
          event_date: '2027-03-10',
          location: 'Ginásio do IFRS',
          max_volunteers: 3,
          enrolled: 1,
        },
      ]);
    });

    it('pede os eventos ordenados por data, já com a contagem de inscritos', async () => {
      prisma.event.findMany.mockResolvedValue([]);

      await eventModel.findAll();

      expect(prisma.event.findMany).toHaveBeenCalledWith({
        include: INCLUDE_ENROLLED,
        orderBy: { event_date: 'asc' },
      });
    });
  });

  describe('findById', () => {
    it('devolve o evento convertido', async () => {
      prisma.event.findUnique.mockResolvedValue(eventRecord({ _count: { volunteers: 2 } }));

      const event = await eventModel.findById(1);

      expect(prisma.event.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include: INCLUDE_ENROLLED,
      });
      expect(event).toMatchObject({ id: 1, event_date: '2027-03-10', enrolled: 2 });
      expect(event).not.toHaveProperty('_count');
    });

    it('devolve undefined quando o evento não existe', async () => {
      prisma.event.findUnique.mockResolvedValue(null);

      expect(await eventModel.findById(99)).toBeUndefined();
    });
  });

  describe('create', () => {
    it('envia a data como objeto Date (UTC) e devolve o evento convertido', async () => {
      prisma.event.create.mockResolvedValue(
        eventRecord({ id: 4, event_date: new Date('2027-04-05T00:00:00.000Z') }),
      );

      const created = await eventModel.create(validEventBody());

      const { data, include } = prisma.event.create.mock.calls[0][0];
      expect(data.event_date).toBeInstanceOf(Date);
      expect(data.event_date.toISOString()).toBe('2027-04-05T00:00:00.000Z');
      expect(data.title).toBe('Mutirão Ambiental');
      expect(include).toEqual(INCLUDE_ENROLLED);
      expect(created).toMatchObject({ id: 4, event_date: '2027-04-05' });
    });
  });

  describe('update', () => {
    it('atualiza pelo id e devolve o evento convertido', async () => {
      prisma.event.update.mockResolvedValue(eventRecord());

      const updated = await eventModel.update(1, validEventBody());

      const args = prisma.event.update.mock.calls[0][0];
      expect(args.where).toEqual({ id: 1 });
      expect(args.data.event_date).toBeInstanceOf(Date);
      expect(updated.enrolled).toBe(1);
    });
  });

  describe('remove', () => {
    it('devolve true quando um registro foi removido', async () => {
      prisma.event.deleteMany.mockResolvedValue({ count: 1 });

      expect(await eventModel.remove(1)).toBe(true);
      expect(prisma.event.deleteMany).toHaveBeenCalledWith({ where: { id: 1 } });
    });

    it('devolve false quando nada foi removido', async () => {
      prisma.event.deleteMany.mockResolvedValue({ count: 0 });

      expect(await eventModel.remove(99)).toBe(false);
    });
  });

  describe('addVolunteer e removeVolunteer', () => {
    it('addVolunteer cria o vínculo entre evento e voluntário', async () => {
      prisma.eventVolunteer.create.mockResolvedValue({});

      await eventModel.addVolunteer(1, 2);

      expect(prisma.eventVolunteer.create).toHaveBeenCalledWith({
        data: { event_id: 1, volunteer_id: 2 },
      });
    });

    it('addVolunteer repassa o erro do Prisma (ex.: inscrição duplicada)', async () => {
      prisma.eventVolunteer.create.mockRejectedValue(
        Object.assign(new Error('dup'), { code: 'P2002' }),
      );

      await expect(eventModel.addVolunteer(1, 2)).rejects.toMatchObject({ code: 'P2002' });
    });

    it('removeVolunteer devolve true/false conforme a inscrição existia', async () => {
      prisma.eventVolunteer.deleteMany.mockResolvedValueOnce({ count: 1 });
      prisma.eventVolunteer.deleteMany.mockResolvedValueOnce({ count: 0 });

      expect(await eventModel.removeVolunteer(1, 2)).toBe(true);
      expect(await eventModel.removeVolunteer(1, 3)).toBe(false);
      expect(prisma.eventVolunteer.deleteMany).toHaveBeenCalledWith({
        where: { event_id: 1, volunteer_id: 2 },
      });
    });
  });
});
