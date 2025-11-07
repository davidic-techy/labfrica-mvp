// We are using 'import' syntax, so we'll need to configure package.json
import { PrismaClient } from "@prisma/client/edge";
import { withAccelerate } from "@prisma/extension-accelerate";

// Initialize the Prisma Client with the Accelerate extension
const prisma = new PrismaClient().$extends(withAccelerate());

// Export the single, accelerated client for the rest of our app
export default prisma;
