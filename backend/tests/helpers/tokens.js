const jwt = require('jsonwebtoken');

/**
 * Gera um JWT assinado com o segredo dos testes.
 * @param {{email: string, role: string}} payload
 * @param {import('jsonwebtoken').SignOptions} [options]
 * @returns {string}
 */
function signToken(payload, options = { expiresIn: '1h' }) {
  return jwt.sign(payload, process.env.JWT_SECRET, options);
}

const adminToken = () => signToken({ email: 'admin@ifrs.edu.br', role: 'admin' });
const userToken = () => signToken({ email: 'user@ifrs.edu.br', role: 'user' });

/** Valor do header Authorization. */
const bearer = (token) => `Bearer ${token}`;

module.exports = { signToken, adminToken, userToken, bearer };
