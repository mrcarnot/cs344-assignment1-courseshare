import './env.js';
import mongoose from 'mongoose';
import { createApp } from './app.js';

const port = Number(process.env.PORT) || 4000;
const app = createApp();
await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
app.listen(port, '127.0.0.1', err => {
  if (err) throw err;
  console.log(`CourseShare is running at http://localhost:${port}`);
});
