const path = require('path');
const dotenv = require('dotenv');
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const { connectDB } = require('./db');
const { ensureDatabaseSeeded } = require('./seed');

(async () => {
  const res = await connectDB();
  if (!res.connected) {
    console.error('[SeedRunner] Could not connect to PostgreSQL:', res.reason);
    process.exit(1);
  }
  await ensureDatabaseSeeded();
  console.log('[SeedRunner] Completed successfully.');
  process.exit(0);
})();
