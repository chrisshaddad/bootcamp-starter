import { prisma } from '../../src/client';
import { seedSuperAdmins, seedOrgAdmins, seedMembers } from './seedUsers';
import { seedOrganizations } from './seedOrganizations';

async function main() {
  // Seed users first (org admins need to exist before organizations)
  await seedSuperAdmins(prisma);
  await seedOrgAdmins(prisma);

  // Seed organizations (links org admins to their orgs)
  await seedOrganizations(prisma);

  // Members belong to an organization, so they come last
  await seedMembers(prisma);
}
main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
