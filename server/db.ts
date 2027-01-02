import { homedir } from 'node:os'
import { join } from 'node:path'
import { Pool } from 'pg'
import { PGlite } from '@electric-sql/pglite'
import type { Room } from '../shared/model'
import type { Repository } from '../shared/rooms'

export async function database(
  url = process.env.DATABASE_URL,
  dir = process.env.PGLITE_DIR || join(homedir(), '.vzhukh-db'),
) {
  const db = url ? new Pool({ connectionString: url }) : new PGlite(dir)
  const query = async (sql: string, params: unknown[] = []) => {
    const result =
      db instanceof Pool
        ? await db.query<{ data: Room }>(sql, params)
        : await db.query<{ data: Room }>(sql, params)
    return result.rows
  }
  await query(
    'CREATE TABLE IF NOT EXISTS vzhukh_rooms(code text primary key, revision integer not null, expires bigint not null, data jsonb not null)',
  )
  const cleanup = () => query('DELETE FROM vzhukh_rooms WHERE expires <= $1', [Date.now()])
  await cleanup()
  const repo: Repository = {
    async read(code) {
      return (await query('SELECT data FROM vzhukh_rooms WHERE code=$1', [code]))[0]?.data ?? null
    },
    async save(r, prior) {
      const values = [r.code, r.version, r.until, JSON.stringify(r)]
      const result =
        prior === 0
          ? await query(
              'INSERT INTO vzhukh_rooms VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING code',
              values,
            )
          : r.owner
            ? await query(
                'UPDATE vzhukh_rooms SET revision=$2,expires=$3,data=$4 WHERE code=$1 AND revision=$5 RETURNING code',
                [...values, prior],
              )
            : await query('DELETE FROM vzhukh_rooms WHERE code=$1 AND revision=$2 RETURNING code', [
                r.code,
                prior,
              ])
      return result.length === 1
    },
  }
  return { repo, cleanup, close: () => (db instanceof Pool ? db.end() : db.close()) }
}
