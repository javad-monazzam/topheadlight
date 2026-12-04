import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema';
import { databaseUrl } from './env';

export * from './schema';
export { slugify } from './slug';
export * from 'drizzle-orm';

const globalForDb = globalThis as unknown as { __thdb?: ReturnType<typeof make> };

function make() {
  const pool = new Pool({ connectionString: databaseUrl(), max: 10 });
  return drizzle(pool, { schema });
}

export const db = globalForDb.__thdb ?? make();
if (process.env.NODE_ENV !== 'production') globalForDb.__thdb = db;

export type Db = typeof db;
export { schema };
