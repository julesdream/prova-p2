/** Registro de evento como o Prisma o devolve (data como Date e contagem de inscritos em _count). */
const eventRecord = (overrides = {}) => ({
  id: 1,
  title: 'Campanha de Doação de Sangue',
  description: 'Parceria com o hemocentro',
  event_date: new Date('2027-03-10T00:00:00.000Z'),
  location: 'Ginásio do IFRS',
  max_volunteers: 3,
  _count: { volunteers: 1 },
  ...overrides,
});

/** Registro de voluntário como o Prisma o devolve. */
const volunteerRecord = (overrides = {}) => ({
  id: 1,
  name: 'Ana Souza',
  email: 'ana@email.com',
  phone: '54999990001',
  ...overrides,
});

/** Corpo válido para POST/PUT /events. */
const validEventBody = (overrides = {}) => ({
  title: 'Mutirão Ambiental',
  description: 'Limpeza do arroio',
  event_date: '2027-04-05',
  location: 'Parque Municipal',
  max_volunteers: 15,
  ...overrides,
});

/** Erro de chave única, como o lançado pelo Prisma (P2002). */
const uniqueViolation = () =>
  Object.assign(new Error('Unique constraint failed'), { code: 'P2002' });

module.exports = { eventRecord, volunteerRecord, validEventBody, uniqueViolation };
