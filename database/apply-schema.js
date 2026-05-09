/**
 * CIE App — Apply Schema to Supabase
 * 
 * Usage:
 *   node apply-schema.js <DATABASE_URL>
 * 
 * Get your DATABASE_URL from:
 *   Supabase → Settings → Database → Connection string → URI
 *   It looks like: postgresql://postgres:[PASSWORD]@db.eljclcneqcphummwnmaf.supabase.co:5432/postgres
 */

const { Client } = require("pg");
const fs = require("fs");
const path = require("path");

const connectionString = process.argv[2];

if (!connectionString) {
  console.error("\nUsage: node apply-schema.js <DATABASE_URL>");
  console.error("\nGet your DATABASE_URL from:");
  console.error("  Supabase → Settings → Database → Connection string → URI");
  console.error("\nExample:");
  console.error("  node apply-schema.js \"postgresql://postgres:mypassword@db.eljclcneqcphummwnmaf.supabase.co:5432/postgres\"\n");
  process.exit(1);
}

async function run() {
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });

  try {
    console.log("Connecting to Supabase...");
    await client.connect();
    console.log("Connected!\n");

    const schemaPath = path.join(__dirname, "schema.sql");
    const sql = fs.readFileSync(schemaPath, "utf8");

    console.log("Applying schema.sql...");
    await client.query(sql);
    console.log("✅ Schema applied successfully!\n");

    // Verify tables were created
    const { rows } = await client.query(`
      SELECT tablename FROM pg_tables
      WHERE schemaname = 'public'
      ORDER BY tablename;
    `);
    console.log("Tables created:");
    rows.forEach(r => console.log("  ✓", r.tablename));

  } catch (err) {
    console.error("\n❌ Error:", err.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

run();
