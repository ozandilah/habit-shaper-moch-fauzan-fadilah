// Runs on container start, after migrations: seeds the demo user unless SEED_DEMO=false.
import { loadConfig } from './config.js';
import { prisma } from './db.js';
import { DEMO_EMAIL, seedDemo } from './demoData.js';

async function main(): Promise<void> {
  if (!loadConfig().SEED_DEMO) {
    console.log('seed: SEED_DEMO=false, skipping demo data');
    return;
  }
  const created = await seedDemo(prisma);
  console.log(created ? `seed: created demo user ${DEMO_EMAIL}` : `seed: demo user ${DEMO_EMAIL} already exists, skipping`);
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
