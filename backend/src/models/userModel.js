const prisma = require('../config/prisma');

/**
 * Busca um usuário pelo e-mail.
 * @param {string} email
 * @returns {Promise<{id: number, email: string, password: string, role: string}|undefined>}
 */
async function findByEmail(email) {
  return (await prisma.user.findUnique({ where: { email } })) ?? undefined;
}

/**
 * Insere um usuário (a senha já deve vir com hash).
 * @param {{email: string, password: string, role?: string}} data
 * @returns {Promise<{id: number, email: string, role: string}>} Usuário criado, sem a senha.
 */
function create({ email, password, role = 'user' }) {
  return prisma.user.create({
    data: { email, password, role },
    select: { id: true, email: true, role: true },
  });
}

module.exports = { findByEmail, create };
