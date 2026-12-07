require('dotenv').config();
const { PrismaClient } = require('@prisma/client');

/**
 * Cliente único do Prisma (singleton do módulo): todas as models compartilham a mesma
 * conexão/pool com o MySQL, definida por DATABASE_URL no .env.
 */
const prisma = new PrismaClient();

module.exports = prisma;
