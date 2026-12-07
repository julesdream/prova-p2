const prisma = require('../config/prisma');

/** Inclui, junto com o evento, a contagem de voluntários inscritos. */
const WITH_ENROLLED = { _count: { select: { volunteers: true } } };

/**
 * Converte o registro do Prisma no formato da API: data como "AAAA-MM-DD" e total de
 * inscritos no campo "enrolled".
 * @param {object} record - Evento retornado pelo Prisma (com _count).
 * @returns {{id: number, title: string, description: ?string, event_date: string, location: string, max_volunteers: number, enrolled: number}}
 */
function toEvent({ _count, event_date, ...event }) {
  return {
    ...event,
    event_date: event_date.toISOString().slice(0, 10),
    enrolled: _count.volunteers,
  };
}

/**
 * Converte os dados da API para o formato do Prisma (coluna DATE recebe um Date em UTC).
 * @param {{event_date: string}} data
 * @returns {object}
 */
function toDatabase(data) {
  return { ...data, event_date: new Date(`${data.event_date}T00:00:00.000Z`) };
}

/** @returns {Promise<object[]>} Todos os eventos (com o total de inscritos), ordenados por data. */
async function findAll() {
  const events = await prisma.event.findMany({
    include: WITH_ENROLLED,
    orderBy: { event_date: 'asc' },
  });
  return events.map(toEvent);
}

/**
 * @param {number} id
 * @returns {Promise<object|undefined>} O evento (com o total de inscritos) ou undefined.
 */
async function findById(id) {
  const event = await prisma.event.findUnique({ where: { id }, include: WITH_ENROLLED });
  return event ? toEvent(event) : undefined;
}

/**
 * Insere um evento.
 * @param {{title: string, description: ?string, event_date: string, location: string, max_volunteers: number}} data
 * @returns {Promise<object>} O evento criado.
 */
async function create(data) {
  const event = await prisma.event.create({ data: toDatabase(data), include: WITH_ENROLLED });
  return toEvent(event);
}

/**
 * Atualiza um evento.
 * @param {number} id
 * @param {{title: string, description: ?string, event_date: string, location: string, max_volunteers: number}} data
 * @returns {Promise<object>} O evento atualizado.
 */
async function update(id, data) {
  const event = await prisma.event.update({
    where: { id },
    data: toDatabase(data),
    include: WITH_ENROLLED,
  });
  return toEvent(event);
}

/**
 * @param {number} id
 * @returns {Promise<boolean>} true se algum registro foi removido.
 */
async function remove(id) {
  const { count } = await prisma.event.deleteMany({ where: { id } });
  return count > 0;
}

/**
 * Inscreve um voluntário em um evento.
 * @param {number} eventId
 * @param {number} volunteerId
 * @throws {Error} Erro P2002 do Prisma se a inscrição já existir.
 */
async function addVolunteer(eventId, volunteerId) {
  await prisma.eventVolunteer.create({ data: { event_id: eventId, volunteer_id: volunteerId } });
}

/**
 * Cancela a inscrição de um voluntário em um evento.
 * @param {number} eventId
 * @param {number} volunteerId
 * @returns {Promise<boolean>} true se a inscrição existia e foi removida.
 */
async function removeVolunteer(eventId, volunteerId) {
  const { count } = await prisma.eventVolunteer.deleteMany({
    where: { event_id: eventId, volunteer_id: volunteerId },
  });
  return count > 0;
}

module.exports = { findAll, findById, create, update, remove, addVolunteer, removeVolunteer };
