import pg from 'pg';
import { createApp } from './app.js';
import { createRepository, initializeDatabase } from './repository.js';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
try {
  await initializeDatabase(pool);
  const server = createApp(createRepository(pool)).listen(Number(process.env.PORT || 3000), '0.0.0.0');
  server.on('listening', () => console.log(`API listening on port ${server.address().port}`));
  for (const signal of ['SIGTERM', 'SIGINT']) {
    process.once(signal, () => server.close(() => pool.end()));
  }
} catch (error) {
  console.error('Database initialization failed:', error.message);
  await pool.end();
  process.exitCode = 1;
}
