import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL);

const rows = await sql`
  SELECT id, category, detail, image_url, created_at
  FROM custom_requests
  ORDER BY id DESC
  LIMIT 5
`;

console.log(rows);