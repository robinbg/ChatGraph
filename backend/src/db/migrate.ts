import { readFileSync } from 'fs';
import { join } from 'path';
import { pool, testConnection } from './index';

async function migrate() {
  console.log('Starting database migration...');

  // Test connection first
  const connected = await testConnection();
  if (!connected) {
    console.error('Cannot connect to database. Please check your DATABASE_URL.');
    process.exit(1);
  }

  try {
    // Read and execute schema
    const schemaPath = join(__dirname, 'schema.sql');
    const schema = readFileSync(schemaPath, 'utf-8');

    console.log('Executing schema...');
    await pool.query(schema);

    console.log('Migration completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

// Run migration if executed directly
if (require.main === module) {
  migrate();
}

export default migrate;
