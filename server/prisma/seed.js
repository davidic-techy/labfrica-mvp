/**
 * @fileoverview Database seed script for Labfrica.
 *
 * This script is executed by `npx prisma db seed`.
 * Its purpose is to populate the database with essential
 * initial data, such as the first 'MINISTRY' admin user,
 * and realistic mock data for labs and test results.
 */

// 1. Core Imports
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

// 2. Constants
const BCRYPT_SALT_ROUNDS = 10;
const ADMIN_EMAIL = "admin@ministry.gov";
const ADMIN_PASSWORD = "admin123";

// 3. Initialize Prisma Client
const prisma = new PrismaClient();

/**
 * @name main
 * @desc The main function to run the seeding logic.
 */
async function main() {
  console.log("Starting database seeding...");

  // 1. Hash the default admin password
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, BCRYPT_SALT_ROUNDS);

  // 2. Create or Update the Admin User (same as before)
  const adminUser = await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: {}, // Don't update if exists
    create: {
      email: ADMIN_EMAIL,
      passwordHash: passwordHash,
      role: "MINISTRY",
    },
  });

  console.log(`Successfully created or found admin user: ${adminUser.email}`);

  // --- NEW: Mock Data Generation ---

  console.log("Cleaning old mock data...");
  // Delete all test results
  await prisma.testResult.deleteMany({});
  // Delete all users who are NOT the admin
  await prisma.user.deleteMany({
    where: {
      email: {
        not: ADMIN_EMAIL,
      },
    },
  });
  // Delete all labs
  await prisma.lab.deleteMany({});
  console.log("Old mock data cleaned.");

  console.log("Creating mock labs and lab users...");

  // --- Mock Lab 1: LUTH ---
  const luthPasswordHash = await bcrypt.hash("lab123", BCRYPT_SALT_ROUNDS);
  const luthLab = await prisma.lab.create({
    data: {
      name: "Lagos University Teaching Hospital (LUTH)",
      region: "Lagos",
      city: "Ikeja",
      latitude: 6.5244,
      longitude: 3.3792,
      // Create the lab's user at the same time
      user: {
        create: {
          email: "lab@luth.gov",
          passwordHash: luthPasswordHash,
          role: "LAB",
        },
      },
    },
    include: {
      user: true, // Include the user data in the result
    },
  });
  console.log(`Created Lab: ${luthLab.name} (User: ${luthLab.user.email})`);

  // --- Mock Lab 2: Kano ---
  const kanoPasswordHash = await bcrypt.hash("lab123", BCRYPT_SALT_ROUNDS);
  const kanoLab = await prisma.lab.create({
    data: {
      name: "Aminu Kano Teaching Hospital",
      region: "Kano",
      city: "Kano",
      latitude: 12.0022,
      longitude: 8.592,
      user: {
        create: {
          email: "lab@kano.gov",
          passwordHash: kanoPasswordHash,
          role: "LAB",
        },
      },
    },
    include: {
      user: true,
    },
  });
  console.log(`Created Lab: ${kanoLab.name} (User: ${kanoLab.user.email})`);

  // --- Mock Lab 3: Enugu ---
  const enuguPasswordHash = await bcrypt.hash("lab123", BCRYPT_SALT_ROUNDS);
  const enuguLab = await prisma.lab.create({
    data: {
      name: "UNTH Enugu",
      region: "Enugu",
      city: "Enugu",
      latitude: 6.4654,
      longitude: 7.551,
      user: {
        create: {
          email: "lab@enugu.gov",
          passwordHash: enuguPasswordHash,
          role: "LAB",
        },
      },
    },
    include: {
      user: true,
    },
  });
  console.log(`Created Lab: ${enuguLab.name} (User: ${enuguLab.user.email})`);

  console.log("Creating mock test results...");

  // Create 5 mock results
  await prisma.testResult.createMany({
    data: [
      // Result 1 (LUTH)
      {
        patientIdentifier: "P001",
        testType: "Malaria RDT",
        result: "Positive",
        labId: luthLab.id,
        submittedById: luthLab.user.id,
      },
      // Result 2 (LUTH)
      {
        patientIdentifier: "P002",
        testType: "Typhoid",
        result: "Negative",
        labId: luthLab.id,
        submittedById: luthLab.user.id,
      },
      // Result 3 (Kano)
      {
        patientIdentifier: "P101",
        testType: "Malaria RDT",
        result: "Positive",
        labId: kanoLab.id,
        submittedById: kanoLab.user.id,
      },
      // Result 4 (Kano)
      {
        patientIdentifier: "P102",
        testType: "COVID-19",
        result: "Negative",
        labId: kanoLab.id,
        submittedById: kanoLab.user.id,
      },
      // Result 5 (Enugu)
      {
        patientIdentifier: "P201",
        testType: "Hepatitis B",
        result: "Positive",
        labId: enuguLab.id,
        submittedById: enuguLab.user.id,
      },
    ],
  });

  console.log("Created 5 mock test results.");
  console.log("Seeding finished successfully.");
}

// 4. Execute the Main Function
main()
  .catch((e) => {
    // Handle any errors that occurred during seeding
    console.error("Seeding failed:");
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    // Always disconnect the Prisma Client at the end
    await prisma.$disconnect();
  });
