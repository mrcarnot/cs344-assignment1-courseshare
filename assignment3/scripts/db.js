// Starts a local MongoDB without installing it. The binary is downloaded on first use.
// Data is kept in ./data. Stop with Ctrl+C.
import { MongoMemoryServer } from 'mongodb-memory-server';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dbPath = fileURLToPath(new URL('../data', import.meta.url));
mkdirSync(dbPath, { recursive: true });
const server = await MongoMemoryServer.create({ instance: { port: 27017, dbPath, storageEngine: 'wiredTiger' } });
console.log(`MongoDB is running at ${server.getUri()}  (Ctrl+C to stop)`);
process.on('SIGINT', async () => {
  await server.stop({ doCleanup: false });
  process.exit(0);
});
setInterval(() => {}, 1 << 30);
