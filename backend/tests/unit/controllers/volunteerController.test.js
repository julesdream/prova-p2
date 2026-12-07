jest.mock('../../../src/services/volunteerService', () => ({
  list: jest.fn(),
  getById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
}));

const volunteerService = require('../../../src/services/volunteerService');
const volunteerController = require('../../../src/controllers/volunteerController');
const mockResponse = require('../../helpers/mockResponse');

describe('controllers/volunteerController', () => {
  beforeEach(() => jest.resetAllMocks());

  it('list responde com os voluntários', async () => {
    volunteerService.list.mockResolvedValue([{ id: 1 }]);
    const res = mockResponse();

    await volunteerController.list({}, res);

    expect(res.json).toHaveBeenCalledWith([{ id: 1 }]);
  });

  it('getOne busca pelo id numérico', async () => {
    volunteerService.getById.mockResolvedValue({ id: 9 });
    const res = mockResponse();

    await volunteerController.getOne({ params: { id: '9' } }, res);

    expect(volunteerService.getById).toHaveBeenCalledWith(9);
    expect(res.json).toHaveBeenCalledWith({ id: 9 });
  });

  it('getOne rejeita id inválido (400)', async () => {
    await expect(
      volunteerController.getOne({ params: { id: '0' } }, mockResponse()),
    ).rejects.toMatchObject({
      status: 400,
    });
  });

  it('create responde 201', async () => {
    volunteerService.create.mockResolvedValue({ id: 4 });
    const res = mockResponse();

    await volunteerController.create({ body: { name: 'D' } }, res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({ id: 4 });
  });

  it('create propaga o erro do service (ex.: 400)', async () => {
    volunteerService.create.mockRejectedValue(
      Object.assign(new Error('inválido'), { status: 400 }),
    );

    await expect(volunteerController.create({ body: {} }, mockResponse())).rejects.toMatchObject({
      status: 400,
    });
  });

  it('update passa id e corpo ao service', async () => {
    volunteerService.update.mockResolvedValue({ id: 1 });
    const res = mockResponse();

    await volunteerController.update({ params: { id: '1' }, body: { name: 'Z' } }, res);

    expect(volunteerService.update).toHaveBeenCalledWith(1, { name: 'Z' });
    expect(res.json).toHaveBeenCalledWith({ id: 1 });
  });

  it('remove responde 204', async () => {
    volunteerService.remove.mockResolvedValue();
    const res = mockResponse();

    await volunteerController.remove({ params: { id: '1' } }, res);

    expect(volunteerService.remove).toHaveBeenCalledWith(1);
    expect(res.status).toHaveBeenCalledWith(204);
  });
});
