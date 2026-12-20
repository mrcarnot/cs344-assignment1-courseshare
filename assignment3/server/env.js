import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const file = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(file)) process.loadEnvFile(file);   // real environment variables take priority
process.env.MONGODB_URI ??= 'mongodb://127.0.0.1:27017/courseshare';
