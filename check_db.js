import pkg from 'pg';
const { Pool } = pkg;
const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });
const run = async () => {
  const { rows } = await pool.query("SELECT id, name, images FROM kosts");
  console.log(JSON.stringify(rows, null, 2));
  process.exit(0);
};
run();
