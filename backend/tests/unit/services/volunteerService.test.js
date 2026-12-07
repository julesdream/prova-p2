jest.mock('../../../src/models/volunteerModel', () => ({
  findAll: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
}));

const volunteerModel = require('../../../src/models/volunteerModel');
const volunteerService = require('../../../src/services/volunteerService');

const validVolunteer = { name: 'Diego Alves', email: 'diego@email.com', phone: '54999990004' };

describe('services/volunteerService', () => {
  beforeEach(() => jest.resetAllMocks());

  it('list devolve o que o model retornar', async () => {
    volunteerModel.findAll.mockResolvedValue([{ id: 1 }]);

    expect(await volunteerService.list()).toEqual([{ id: 1 }]);
  });

  describe('getById', () => {
    it('devolve o voluntário encontrado', async () => {
      volunteerModel.findById.mockResolvedValue({ id: 1 });

      expect(await volunteerService.getById(1)).toEqual({ id: 1 });
    });

    it('lança 404 quando não existe', async () => {
      volunteerModel.findById.mockResolvedValue(undefined);

      await expect(volunteerService.getById(1)).rejects.toMatchObject({
        status: 404,
        message: 'Voluntário não encontrado',
      });
    });
  });

  describe('create', () => {
    it('limpa os textos antes de gravar', async () => {
      volunteerModel.create.mockImplementation(async (data) => ({ id: 4, ...data }));

      await volunteerService.create({ name: '  Diego ', email: ' diego@email.com ' });

      expect(volunteerModel.create).toHaveBeenCalledWith({
        name: 'Diego',
        email: 'diego@email.com',
        phone: null,
      });
    });

    it('exige nome e e-mail válido (400) sem chamar o model', async () => {
      await expect(volunteerService.create({ ...validVolunteer, name: ' ' })).rejects.toMatchObject(
        {
          status: 400,
        },
      );
      await expect(
        volunteerService.create({ ...validVolunteer, email: 'sem-arroba' }),
      ).rejects.toMatchObject({ status: 400 });
      expect(volunteerModel.create).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('atualiza um voluntário existente', async () => {
      volunteerModel.findById.mockResolvedValue({ id: 1 });
      volunteerModel.update.mockResolvedValue({ id: 1, ...validVolunteer });

      await volunteerService.update(1, validVolunteer);

      expect(volunteerModel.update).toHaveBeenCalledWith(1, validVolunteer);
    });

    it('lança 404 quando não existe', async () => {
      volunteerModel.findById.mockResolvedValue(undefined);

      await expect(volunteerService.update(1, validVolunteer)).rejects.toMatchObject({
        status: 404,
      });
      expect(volunteerModel.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('exclui um voluntário existente', async () => {
      volunteerModel.findById.mockResolvedValue({ id: 1 });

      await volunteerService.remove(1);

      expect(volunteerModel.remove).toHaveBeenCalledWith(1);
    });

    it('lança 404 quando não existe', async () => {
      volunteerModel.findById.mockResolvedValue(undefined);

      await expect(volunteerService.remove(1)).rejects.toMatchObject({ status: 404 });
      expect(volunteerModel.remove).not.toHaveBeenCalled();
    });
  });
});
