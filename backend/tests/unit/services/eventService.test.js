jest.mock('../../../src/models/eventModel', () => ({
  findAll: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
  addVolunteer: jest.fn(),
  removeVolunteer: jest.fn(),
}));
jest.mock('../../../src/models/volunteerModel', () => ({
  findById: jest.fn(),
  findByEvent: jest.fn(),
}));

const eventModel = require('../../../src/models/eventModel');
const volunteerModel = require('../../../src/models/volunteerModel');
const eventService = require('../../../src/services/eventService');
const { validEventBody, uniqueViolation } = require('../../helpers/fixtures');

const eventWith = (enrolled, maxVolunteers = 3) => ({
  id: 1,
  max_volunteers: maxVolunteers,
  enrolled,
});

describe('services/eventService', () => {
  beforeEach(() => jest.resetAllMocks());

  describe('list e getById', () => {
    it('list devolve o que o model retornar', async () => {
      eventModel.findAll.mockResolvedValue([eventWith(0)]);

      expect(await eventService.list()).toEqual([eventWith(0)]);
    });

    it('getById devolve o evento encontrado', async () => {
      eventModel.findById.mockResolvedValue(eventWith(0));

      expect(await eventService.getById(1)).toEqual(eventWith(0));
    });

    it('getById lança 404 quando o evento não existe', async () => {
      eventModel.findById.mockResolvedValue(undefined);

      await expect(eventService.getById(99)).rejects.toMatchObject({
        status: 404,
        message: 'Evento não encontrado',
      });
    });
  });

  describe('create', () => {
    it('limpa os textos e usa 10 vagas por padrão', async () => {
      eventModel.create.mockImplementation(async (data) => data);

      await eventService.create({
        title: '  Mutirão ',
        event_date: '2027-04-05',
        location: ' Parque ',
      });

      expect(eventModel.create).toHaveBeenCalledWith({
        title: 'Mutirão',
        description: null,
        event_date: '2027-04-05',
        location: 'Parque',
        max_volunteers: 10,
      });
    });

    it('valida os campos obrigatórios (400) sem chamar o model', async () => {
      const invalidBodies = [
        validEventBody({ title: '  ' }),
        validEventBody({ location: undefined }),
        validEventBody({ event_date: '2027-13-40' }),
        validEventBody({ max_volunteers: 0 }),
        validEventBody({ max_volunteers: 2.5 }),
      ];

      for (const body of invalidBodies) {
        await expect(eventService.create(body)).rejects.toMatchObject({ status: 400 });
      }
      expect(eventModel.create).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('lança 404 quando o evento não existe', async () => {
      eventModel.findById.mockResolvedValue(undefined);

      await expect(eventService.update(1, validEventBody())).rejects.toMatchObject({ status: 404 });
    });

    it('não permite limite menor que o total de inscritos (409)', async () => {
      eventModel.findById.mockResolvedValue(eventWith(4, 10));

      await expect(
        eventService.update(1, validEventBody({ max_volunteers: 3 })),
      ).rejects.toMatchObject({ status: 409 });
      expect(eventModel.update).not.toHaveBeenCalled();
    });

    it('atualiza quando o limite é igual ao total de inscritos', async () => {
      eventModel.findById.mockResolvedValue(eventWith(4, 10));
      eventModel.update.mockResolvedValue({ id: 1 });

      await eventService.update(1, validEventBody({ max_volunteers: 4 }));

      expect(eventModel.update).toHaveBeenCalledTimes(1);
    });
  });

  describe('remove', () => {
    it('exclui um evento existente', async () => {
      eventModel.findById.mockResolvedValue(eventWith(0));

      await eventService.remove(1);

      expect(eventModel.remove).toHaveBeenCalledWith(1);
    });

    it('lança 404 quando o evento não existe', async () => {
      eventModel.findById.mockResolvedValue(undefined);

      await expect(eventService.remove(1)).rejects.toMatchObject({ status: 404 });
      expect(eventModel.remove).not.toHaveBeenCalled();
    });
  });

  describe('listVolunteers', () => {
    it('lista os inscritos do evento', async () => {
      eventModel.findById.mockResolvedValue(eventWith(1));
      volunteerModel.findByEvent.mockResolvedValue([{ id: 5 }]);

      expect(await eventService.listVolunteers(1)).toEqual([{ id: 5 }]);
    });

    it('lança 404 quando o evento não existe', async () => {
      eventModel.findById.mockResolvedValue(undefined);

      await expect(eventService.listVolunteers(1)).rejects.toMatchObject({ status: 404 });
    });
  });

  describe('registerVolunteer', () => {
    it('inscreve o voluntário quando há vagas', async () => {
      eventModel.findById.mockResolvedValue(eventWith(2, 3));
      volunteerModel.findById.mockResolvedValue({ id: 5 });

      await eventService.registerVolunteer(1, 5);

      expect(eventModel.addVolunteer).toHaveBeenCalledWith(1, 5);
    });

    it('bloqueia com 409 "Evento lotado" quando o limite foi atingido', async () => {
      eventModel.findById.mockResolvedValue(eventWith(3, 3));
      volunteerModel.findById.mockResolvedValue({ id: 5 });

      await expect(eventService.registerVolunteer(1, 5)).rejects.toMatchObject({
        status: 409,
        message: 'Evento lotado',
      });
      expect(eventModel.addVolunteer).not.toHaveBeenCalled();
    });

    it('traduz a violação de chave única (P2002) em 409 de inscrição duplicada', async () => {
      eventModel.findById.mockResolvedValue(eventWith(1, 3));
      volunteerModel.findById.mockResolvedValue({ id: 5 });
      eventModel.addVolunteer.mockRejectedValue(uniqueViolation());

      await expect(eventService.registerVolunteer(1, 5)).rejects.toMatchObject({
        status: 409,
        message: 'Voluntário já inscrito neste evento',
      });
    });

    it('repassa erros inesperados do banco', async () => {
      eventModel.findById.mockResolvedValue(eventWith(1, 3));
      volunteerModel.findById.mockResolvedValue({ id: 5 });
      eventModel.addVolunteer.mockRejectedValue(new Error('conexão perdida'));

      await expect(eventService.registerVolunteer(1, 5)).rejects.toThrow('conexão perdida');
    });

    it('lança 404 quando o evento não existe', async () => {
      eventModel.findById.mockResolvedValue(undefined);

      await expect(eventService.registerVolunteer(1, 5)).rejects.toMatchObject({ status: 404 });
    });

    it('lança 404 quando o voluntário não existe', async () => {
      eventModel.findById.mockResolvedValue(eventWith(0, 3));
      volunteerModel.findById.mockResolvedValue(undefined);

      await expect(eventService.registerVolunteer(1, 99)).rejects.toMatchObject({
        status: 404,
        message: 'Voluntário não encontrado',
      });
    });
  });

  describe('unregisterVolunteer', () => {
    it('cancela uma inscrição existente', async () => {
      eventModel.findById.mockResolvedValue(eventWith(1));
      eventModel.removeVolunteer.mockResolvedValue(true);

      await eventService.unregisterVolunteer(1, 5);

      expect(eventModel.removeVolunteer).toHaveBeenCalledWith(1, 5);
    });

    it('lança 404 quando a inscrição não existe', async () => {
      eventModel.findById.mockResolvedValue(eventWith(1));
      eventModel.removeVolunteer.mockResolvedValue(false);

      await expect(eventService.unregisterVolunteer(1, 5)).rejects.toMatchObject({ status: 404 });
    });
  });
});
