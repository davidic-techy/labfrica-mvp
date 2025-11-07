/**
 * @fileoverview Lab controller for the Labfrica API.
 *
 * This file contains the business logic for the Lab portal,
 * allowing authenticated labs to submit test results and
 * retrieve their own result history.
 */

// 1. Core Imports
import prisma from "../services/prisma.service.js";

/**
 * @name submitTestResult
 * @desc Allows an authenticated lab to submit a new test result.
 * @route POST /api/v1/lab/results
 * @access Private (Lab Only)
 *
 * @param {object} req - Express request object.
 * - `req.body` contains { patientIdentifier, testType, result, notes }
 * - `req.user` is attached by auth middleware and contains { userId, labId, role }
 * @param {object} res - Express response object.
 */
export const submitTestResult = async (req, res) => {
  try {
    // 1. Get data from the request body
    const { patientIdentifier, testType, result, notes } = req.body;

    // 2. Get user and lab ID from the authenticated token
    // This is guaranteed to exist by the checkAuth and checkRole middleware
    const { userId, labId } = req.user;

    // 3. Validation: Check for required fields
    if (!patientIdentifier || !testType || !result) {
      return res
        .status(400)
        .json({
          message: "patientIdentifier, testType, and result are required.",
        });
    }

    // 4. Create the new test result in the database
    // We link it to the lab (labId) and the user who submitted it (submittedById)
    const newTestResult = await prisma.testResult.create({
      data: {
        patientIdentifier,
        testType,
        result,
        notes: notes || null, // Handle optional 'notes' field
        lab: {
          connect: { id: labId }, // Link to the lab
        },
        submittedBy: {
          connect: { id: userId }, // Link to the user
        },
      },
    });

    // 5. Send Success Response
    res
      .status(201)
      .json({
        message: "Test result submitted successfully.",
        data: newTestResult,
      });
  } catch (error) {
    // 6. Error Handling
    console.error("Submit Test Result Error:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};

/**
 * @name getMyLabResults
 * @desc Retrieves all test results for the currently authenticated lab.
 * @route GET /api/v1/lab/results
 * @access Private (Lab Only)
 *
 * @param {object} req - Express request object.
 * - `req.user` is attached by auth middleware and contains { userId, labId, role }
 * @param {object} res - Express response object.
 */
export const getMyLabResults = async (req, res) => {
  try {
    // 1. Get lab ID from the authenticated token
    const { labId } = req.user;

    // 2. Find all test results for that specific lab
    const results = await prisma.testResult.findMany({
      where: {
        labId: labId,
      },
      orderBy: {
        createdAt: "desc", // Show the most recent results first
      },
      include: {
        // We can also include who submitted it (if needed)
        // submittedBy: {
        //   select: { email: true }
        // }
      },
    });

    // 3. Send Success Response
    res.status(200).json(results);
  } catch (error) {
    // 4. Error Handling
    console.error("Get My Lab Results Error:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};
