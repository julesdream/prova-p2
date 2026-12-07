const prisma = require('../config/prisma');

/** @returns {Promise<object[]>} Todos os voluntários, em ordem alfabética. */
function findAll() {
  return prisma.volunteer.findMany({ orderBy: { name: 'asc' } });
}

/**
 * @param {number} id
 * @returns {Promise<object|undefined>} O voluntário ou undefined se não existir.
 */
async function findById(id) {
  return (await prisma.volunteer.findUnique({ where: { id } })) ?? undefined;
}

/**
 * Lista os voluntários inscritos em um evento.
 * @param {number} eventId
 * @returns {Promise<object[]>}
 */
function findByEvent(eventId) {
  return prisma.volunteer.findMany({
    where: { events: { some: { event_id: eventId } } },
    orderBy: { name: 'asc' },
  });
}

/**
 * @param {{name: string, email: string, phone: ?string}} data
 * @returns {Promise<object>} O voluntário criado.
 */
function create(data) {
  return prisma.volunteer.create({ data });
}

/**
 * @param {number} id
 * @param {{name: string, email: string, phone: ?string}} data
 * @returns {Promise<object>} O voluntário atualizado.
 */
function update(id, data) {
  return prisma.volunteer.update({ where: { id }, data });
}

/**
 * @param {number} id
 * @returns {Promise<boolean>} true se removeu.
 */
async function remove(id) {
  const { count } = await prisma.volunteer.deleteMany({ where: { id } });
  return count > 0;
}

module.exports = { findAll, findById, findByEvent, create, update, remove };
