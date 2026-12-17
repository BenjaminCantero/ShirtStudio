import { PrismaPg } from "@prisma/adapter-pg";
import { DEFAULT_DEV_USER } from "../src/config/env";
import { PrismaClient } from "../src/generated/prisma/client";

/** Siembra (idempotente) el usuario fijo de pruebas. Configurable con DEV_USER_ID/EMAIL/NAME. */
async function main(): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Falta DATABASE_URL");
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  const id = (process.env.DEV_USER_ID ?? DEFAULT_DEV_USER.id).toLowerCase();
  const email = process.env.DEV_USER_EMAIL ?? DEFAULT_DEV_USER.email;
  const nombre = process.env.DEV_USER_NAME ?? DEFAULT_DEV_USER.nombre;
  try {
    await prisma.user.upsert({
      where: { id },
      create: { id, email, nombre },
      update: { email, nombre },
    });
    console.log(`Usuario de prueba listo: ${email} (${id})`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
