jest.mock('../../../src/services/eventService', () => ({
  list: jest.fn(),
  getById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
  listVolunteers: jest.fn(),
  registerVolunteer: jest.fn(),
  unregisterVolunteer: jest.fn(),
}));

const eventService = require('../../../src/services/eventService');
const eventController = require('../../../src/controllers/eventController');
const mockResponse = require('../../helpers/mockResponse');

describe('controllers/eventController', () => {
  beforeEach(() => jest.resetAllMocks());

  it('list responde com os eventos do service', async () => {
    eventService.list.mockResolvedValue([{ id: 1 }]);
    const res = mockResponse();

    await eventController.list({}, res);

    expect(res.json).toHaveBeenCalledWith([{ id: 1 }]);
  });

  it('getOne converte o id da rota para número', async () => {
    eventService.getById.mockResolvedValue({ id: 7 });
    const res = mockResponse();

    await eventController.getOne({ params: { id: '7' } }, res);

    expect(eventService.getById).toHaveBeenCalledWith(7);
    expect(res.json).toHaveBeenCalledWith({ id: 7 });
  });

  it('getOne rejeita id inválido (400) sem chamar o service', async () => {
    await expect(
      eventController.getOne({ params: { id: 'abc' } }, mockResponse()),
    ).rejects.toMatchObject({
      status: 400,
    });
    expect(eventService.getById).not.toHaveBeenCalled();
  });

  it('create responde 201 com o evento criado', async () => {
    eventService.create.mockResolvedValue({ id: 4 });
    const res = mockResponse();

    await eventController.create({ body: { title: 'X' } }, res);

    expect(eventService.create).toHaveBeenCalledWith({ title: 'X' });
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({ id: 4 });
  });

  it('create propaga o erro de validação do service', async () => {
    eventService.create.mockRejectedValue(Object.assign(new Error('inválido'), { status: 400 }));

    await expect(eventController.create({ body: {} }, mockResponse())).rejects.toMatchObject({
      status: 400,
    });
  });

  it('update passa id e corpo ao service', async () => {
    eventService.update.mockResolvedValue({ id: 2 });
    const res = mockResponse();

    await eventController.update({ params: { id: '2' }, body: { title: 'Y' } }, res);

    expect(eventService.update).toHaveBeenCalledWith(2, { title: 'Y' });
    expect(res.json).toHaveBeenCalledWith({ id: 2 });
  });

  it('remove responde 204 sem corpo', async () => {
    eventService.remove.mockResolvedValue();
    const res = mockResponse();

    await eventController.remove({ params: { id: '3' } }, res);

    expect(eventService.remove).toHaveBeenCalledWith(3);
    expect(res.status).toHaveBeenCalledWith(204);
    expect(res.send).toHaveBeenCalledTimes(1);
  });

  it('listVolunteers responde com os inscritos', async () => {
    eventService.listVolunteers.mockResolvedValue([{ id: 5 }]);
    const res = mockResponse();

    await eventController.listVolunteers({ params: { id: '1' } }, res);

    expect(eventService.listVolunteers).toHaveBeenCalledWith(1);
    expect(res.json).toHaveBeenCalledWith([{ id: 5 }]);
  });

  it('registerVolunteer responde 201 e converte ids', async () => {
    eventService.registerVolunteer.mockResolvedValue();
    const res = mockResponse();

    await eventController.registerVolunteer(
      { params: { id: '1' }, body: { volunteer_id: 2 } },
      res,
    );

    expect(eventService.registerVolunteer).toHaveBeenCalledWith(1, 2);
    expect(res.status).toHaveBeenCalledWith(201);
  });

  it('registerVolunteer rejeita volunteer_id ausente (400)', async () => {
    await expect(
      eventController.registerVolunteer({ params: { id: '1' }, body: {} }, mockResponse()),
    ).rejects.toMatchObject({ status: 400 });
    expect(eventService.registerVolunteer).not.toHaveBeenCalled();
  });

  it('unregisterVolunteer responde 204', async () => {
    eventService.unregisterVolunteer.mockResolvedValue();
    const res = mockResponse();

    await eventController.unregisterVolunteer({ params: { id: '1', volunteerId: '2' } }, res);

    expect(eventService.unregisterVolunteer).toHaveBeenCalledWith(1, 2);
    expect(res.status).toHaveBeenCalledWith(204);
  });
});
