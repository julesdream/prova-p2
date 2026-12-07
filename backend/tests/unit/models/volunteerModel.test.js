jest.mock('../../../src/config/prisma', () => require('../../helpers/prismaMock'));

const prisma = require('../../../src/config/prisma');
const volunteerModel = require('../../../src/models/volunteerModel');
const { volunteerRecord } = require('../../helpers/fixtures');

describe('models/volunteerModel', () => {
  beforeEach(() => jest.resetAllMocks());

  it('findAll pede os voluntários em ordem alfabética', async () => {
    prisma.volunteer.findMany.mockResolvedValue([volunteerRecord()]);

    const volunteers = await volunteerModel.findAll();

    expect(prisma.volunteer.findMany).toHaveBeenCalledWith({ orderBy: { name: 'asc' } });
    expect(volunteers).toEqual([volunteerRecord()]);
  });

  it('findById devolve o voluntário ou undefined', async () => {
    prisma.volunteer.findUnique.mockResolvedValueOnce(volunteerRecord());
    prisma.volunteer.findUnique.mockResolvedValueOnce(null);

    expect(await volunteerModel.findById(1)).toEqual(volunteerRecord());
    expect(await volunteerModel.findById(99)).toBeUndefined();
    expect(prisma.volunteer.findUnique).toHaveBeenCalledWith({ where: { id: 1 } });
  });

  it('findByEvent filtra pelos voluntários inscritos no evento', async () => {
    prisma.volunteer.findMany.mockResolvedValue([volunteerRecord()]);

    await volunteerModel.findByEvent(7);

    expect(prisma.volunteer.findMany).toHaveBeenCalledWith({
      where: { events: { some: { event_id: 7 } } },
      orderBy: { name: 'asc' },
    });
  });

  it('create grava os dados informados', async () => {
    const data = { name: 'Diego Alves', email: 'diego@email.com', phone: null };
    prisma.volunteer.create.mockResolvedValue({ id: 4, ...data });

    const created = await volunteerModel.create(data);

    expect(prisma.volunteer.create).toHaveBeenCalledWith({ data });
    expect(created.id).toBe(4);
  });

  it('update atualiza pelo id', async () => {
    const data = { name: 'Ana Souza Silva', email: 'ana@email.com', phone: null };
    prisma.volunteer.update.mockResolvedValue({ id: 1, ...data });

    await volunteerModel.update(1, data);

    expect(prisma.volunteer.update).toHaveBeenCalledWith({ where: { id: 1 }, data });
  });

  it('remove devolve true/false conforme o número de registros removidos', async () => {
    prisma.volunteer.deleteMany.mockResolvedValueOnce({ count: 1 });
    prisma.volunteer.deleteMany.mockResolvedValueOnce({ count: 0 });

    expect(await volunteerModel.remove(1)).toBe(true);
    expect(await volunteerModel.remove(99)).toBe(false);
  });
});
