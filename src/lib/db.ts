import { neon } from "@neondatabase/serverless";

const databaseUrl = import.meta.env.DATABASE_URL;

if (!databaseUrl) {
    throw new Error("Falta la variable DATABASE_URL");
}

export const sql = neon(databaseUrl);