import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

// Pool de conexiones de alto rendimiento para PostgreSQL 18.6
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20, // Conexiones concurrentes máximas en el pool
  idleTimeoutMillis: 30000, // Cerrar conexiones ociosas tras 30s
  connectionTimeoutMillis: 5000, // Timeout de conexión en 5s
});

const adapter = new PrismaPg(pool);

const prisma = new PrismaClient({
  adapter,
  log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
});

export { pool };
export default prisma;