import 'dotenv/config';
import app from './app.js';
import { initDb } from './db.js';

const port = process.env.PORT || 5000;

// Initialize SQLite Database schema and seeds
try {
  await initDb();
  console.log('Database initialized successfully.');
} catch (error) {
  console.error('Failed to initialize database:', error);
}

// Start Server listening
app.listen(port, () => {
  console.log(`CIT Nexus Express server listening at http://localhost:${port}`);
});
