import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

// Pool de conexiones de alto rendimiento para PostgreSQL 18.6
const isTestEnv = process.env.NODE_ENV === "test" || process.argv.some((a) => a.includes("test"));
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: isTestEnv ? 5 : 20, // Conexiones concurrentes máximas en el pool
  idleTimeoutMillis: isTestEnv ? 500 : 30000, // En pruebas cerrar en 500ms para salida limpia
  connectionTimeoutMillis: 5000, // Timeout de conexión en 5s
});

const adapter = new PrismaPg(pool);

const prisma = new PrismaClient({
  adapter,
  log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
});

export { pool };
export default prisma;