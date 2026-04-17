import dotenv from 'dotenv';
import app from './app.js';
import { getPool } from './config/db.js';

dotenv.config();

const port = process.env.PORT || 5000;

async function startServer() {
  try {
    await getPool();
    app.listen(port, () => {
      console.log(`Trash2Cash API running on http://localhost:${port}`);
    });
  } catch (error) {
    console.error('Unable to start server:', error.message);
    process.exit(1);
  }
}

startServer();

