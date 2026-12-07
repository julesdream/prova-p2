/**
 * Seed do banco: popula usuários, voluntários, eventos e inscrições fictícios.
 * Uso: `npm run prisma:seed` (ou automaticamente após `prisma migrate reset`).
 * É idempotente: pode ser executado várias vezes sem duplicar registros.
 */
const prisma = require('../src/config/prisma');
const { hashPassword } = require('../src/utils/password');

const DEFAULT_PASSWORD = '123456';

const users = [
  { email: 'admin@ifrs.edu.br', role: 'admin' },
  { email: 'user@ifrs.edu.br', role: 'user' },
];

const volunteers = [
  { name: 'Ana Souza', email: 'ana@email.com', phone: '54999990001' },
  { name: 'Bruno Lima', email: 'bruno@email.com', phone: '54999990002' },
  { name: 'Carla Dias', email: 'carla@email.com', phone: '54999990003' },
];

const events = [
  {
    title: 'Campanha de Doação de Sangue',
    description: 'Parceria com o hemocentro',
    event_date: '2027-03-10',
    location: 'Ginásio do IFRS',
    max_volunteers: 3,
  },
  {
    title: 'Arrecadação de Alimentos',
    description: 'Alimentos não perecíveis',
    event_date: '2027-03-20',
    location: 'Hall de entrada',
    max_volunteers: 10,
  },
  {
    title: 'Mutirão Ambiental',
    description: 'Limpeza do arroio',
    event_date: '2027-04-05',
    location: 'Parque Municipal',
    max_volunteers: 15,
  },
];

/** Inscrições iniciais: [título do evento, e-mail do voluntário]. */
const enrollments = [
  ['Campanha de Doação de Sangue', 'ana@email.com'],
  ['Arrecadação de Alimentos', 'bruno@email.com'],
];

/** Cria os usuários (senha 123456, guardada com hash scrypt). */
async function seedUsers() {
  const password = await hashPassword(DEFAULT_PASSWORD);
  for (const user of users) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: {},
      create: { ...user, password },
    });
  }
}

/** Cria os voluntários, usando o e-mail (único) como chave. */
async function seedVolunteers() {
  for (const volunteer of volunteers) {
    await prisma.volunteer.upsert({
      where: { email: volunteer.email },
      update: {},
      create: volunteer,
    });
  }
}

/** Cria os eventos, usando o título como chave de comparação. */
async function seedEvents() {
  for (const event of events) {
    const exists = await prisma.event.findFirst({ where: { title: event.title } });
    if (!exists) {
      await prisma.event.create({
        data: { ...event, event_date: new Date(`${event.event_date}T00:00:00.000Z`) },
      });
    }
  }
}

/** Cria as inscrições iniciais, ignorando as que já existem. */
async function seedEnrollments() {
  const data = [];
  for (const [title, email] of enrollments) {
    const event = await prisma.event.findFirst({ where: { title } });
    const volunteer = await prisma.volunteer.findUnique({ where: { email } });
    data.push({ event_id: event.id, volunteer_id: volunteer.id });
  }
  await prisma.eventVolunteer.createMany({ data, skipDuplicates: true });
}

async function main() {
  await seedUsers();
  await seedVolunteers();
  await seedEvents();
  await seedEnrollments();
  console.log('Seed concluído: usuários, voluntários, eventos e inscrições criados.');
}

main()
  .catch((error) => {
    console.error('Falha ao executar o seed:', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
