import prisma from '../../db';

export async function disconnectTestDb(): Promise<void> {
  // En suite compartida, el pool de pg con idleTimeoutMillis: 500ms drena automáticamente
}
