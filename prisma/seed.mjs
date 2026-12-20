// Clean-install seed: admin account, default business profile, opening
// hours. No sample services, staff, or bookings.
import { PrismaClient } from "@prisma/client";
import { randomBytes, scrypt } from "node:crypto";
import { promisify } from "node:util";

const prisma = new PrismaClient();
const scryptAsync = promisify(scrypt);

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derived = await scryptAsync(password, salt, 64);
  return `${salt}:${derived.toString("hex")}`;
}

async function main() {
  await prisma.businessSettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });

  const admins = await prisma.adminUser.count();
  if (admins === 0) {
    await prisma.adminUser.create({
      data: { username: "admin", passwordHash: await hashPassword("admin") },
    });
    console.log("Admin account created: admin / admin");
  }

  const hours = await prisma.openingHour.count();
  if (hours === 0) {
    await prisma.openingHour.createMany({
      data: [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
        dayOfWeek,
        openMin: 9 * 60,
        closeMin: 20 * 60,
        closed: dayOfWeek === 0,
      })),
    });
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
