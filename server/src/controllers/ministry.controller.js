/**
 * @fileoverview Ministry controller for the Labfrica API.
 *
 * This file contains the business logic for the Ministry portal,
 * including lab registration, dashboard data aggregation, and
 * retrieving all registered labs.
 */

// 1. Core Imports
import prisma from "../services/prisma.service.js";
import bcrypt from "bcrypt";
import { Prisma } from "@prisma/client";

// 2. Constants
const BCRYPT_SALT_ROUNDS = 10;

/**
 * @name registerLab
 * @desc Creates a new Lab and a corresponding User login for that lab.
 * This function uses a transaction to ensure both records are created
 * or neither is.
 * @route POST /api/v1/ministry/labs
 * @access Private (Ministry Only)
 *
 * @param {object} req - Express request object.
 * Body contains { name, region, city, latitude, longitude, labUserEmail, labUserPassword }.
 * @param {object} res - Express response object.
 */
export const registerLab = async (req, res) => {
  const {
    name,
    region,
    city,
    latitude,
    longitude,
    labUserEmail,
    labUserPassword,
  } = req.body;

  // 1. Validation: Check for all required fields
  if (
    !name ||
    !region ||
    !city ||
    !latitude ||
    !longitude ||
    !labUserEmail ||
    !labUserPassword
  ) {
    return res.status(400).json({ message: "All fields are required." });
  }

  // 2. Password Strength (Simple Check)
  if (labUserPassword.length < 6) {
    return res
      .status(400)
      .json({ message: "Password must be at least 6 characters long." });
  }

  try {
    // 3. Hash the password for the new lab user
    const passwordHash = await bcrypt.hash(labUserPassword, BCRYPT_SALT_ROUNDS);

    // 4. Database Transaction
    // We use a transaction to create both the Lab and its User.
    // If either creation fails (e.g., email already exists),
    // the entire operation is rolled back.
    const newLab = await prisma.$transaction(async (tx) => {
      // Create the Lab first
      const lab = await tx.lab.create({
        data: {
          name,
          region,
          city,
          latitude: parseFloat(latitude),
          longitude: parseFloat(longitude),
        },
      });

      // Create the User, linking it to the new Lab
      await tx.user.create({
        data: {
          email: labUserEmail.toLowerCase(),
          passwordHash: passwordHash,
          role: "LAB",
          labId: lab.id, // Link the user to the lab
        },
      });

      return lab; // Return the newly created lab
    });

    // 5. Success Response
    res
      .status(201)
      .json({ message: "Lab registered successfully.", data: newLab });
  } catch (error) {
    // 6. Error Handling
    // Check for Prisma's unique constraint violation error (P2002)
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      // Check which field caused the error
      if (error.meta?.target?.includes("email")) {
        return res
          .status(409)
          .json({ message: "This email is already registered." });
      }
    }

    // Generic error
    console.error("Lab Registration Error:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};

/**
 * @name getMinistryDashboard
 * @desc Retrieves aggregated data for the ministry dashboard.
 * @route GET /api/v1/ministry/dashboard
 * @access Private (Ministry Only)
 *
 * @param {object} req - Express request object.
 * @param {object} res - Express response object.
 */
export const getMinistryDashboard = async (req, res) => {
  try {
    // 1. Run database queries in parallel for efficiency
    const [totalLabs, totalTests, recentResults, labTestCounts] =
      await Promise.all([
        // Query 1: Get total number of labs
        prisma.lab.count(),

        // Query 2: Get total number of tests
        prisma.testResult.count(),

        // Query 3: Get 5 most recent test results
        prisma.testResult.findMany({
          take: 5,
          orderBy: { createdAt: "desc" },
          include: {
            lab: { select: { name: true } }, // Include lab name
          },
        }),

        // Query 4: Get test counts grouped by lab
        prisma.testResult.groupBy({
          by: ["labId"],
          _count: {
            id: true, // Count tests (by id) for each lab
          },
        }),
      ]);

    // 2. Data Processing for 'Tests by Region'
    // We need to map the lab counts to their regions
    const labs = await prisma.lab.findMany({
      select: { id: true, region: true },
    });

    // Create a simple map for (labId -> region)
    const labRegionMap = new Map(labs.map((lab) => [lab.id, lab.region]));

    // Aggregate counts by region
    const testsByRegion = labTestCounts.reduce((acc, labCount) => {
      const region = labRegionMap.get(labCount.labId) || "Unknown";
      const count = labCount._count.id;

      acc[region] = (acc[region] || 0) + count;
      return acc;
    }, {});

    // Convert from { Lagos: 50, Kano: 30 } to [{ region: 'Lagos', count: 50 }, ...]
    const testsByRegionArray = Object.entries(testsByRegion).map(
      ([region, count]) => ({
        region,
        count,
      })
    );

    // 3. Send final aggregated response
    res.status(200).json({
      totalLabs,
      totalTests,
      recentResults,
      testsByRegion: testsByRegionArray,
    });
  } catch (error) {
    console.error("Dashboard Data Error:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};

/**
 * @name getAllLabs
 * @desc Retrieves a list of all registered labs.
 * @route GET /api/v1/ministry/labs
 * @access Private (Ministry Only)
 *
 * @param {object} req - Express request object.
 * @param {object} res - Express response object.
 */
export const getAllLabs = async (req, res) => {
  try {
    // 1. Find all labs
    // We also include a count of test results for each lab
    const labs = await prisma.lab.findMany({
      select: {
        id: true,
        name: true,
        region: true,
        city: true,
        latitude: true,
        longitude: true,
        createdAt: true,
        _count: {
          select: { testResults: true }, // Efficiently count related tests
        },
      },
      orderBy: {
        name: "asc",
      },
    });

    // 2. Send response
    res.status(200).json(labs);
  } catch (error) {
    console.error("Get All Labs Error:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};
