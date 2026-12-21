import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const MIGRATION = new URL("../supabase/migrations/20261222000000_accounts.sql", import.meta.url);

/** An in memory Postgres with the parts of Supabase the migration relies on. */
export async function openDatabase() {
  const db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text, email_confirmed_at timestamptz);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;
  `);
  await db.exec(readFileSync(MIGRATION, "utf8"));

  async function as<T>(role: "anon" | "authenticated", uid: string, work: (query: PGlite["query"]) => Promise<T>): Promise<T> {
    return db.transaction(async (tx) => {
      await tx.query("select set_config('request.uid', $1, true)", [uid]);
      await tx.exec(`set local role ${role}`);
      return work(tx.query.bind(tx) as PGlite["query"]);
    });
  }

  return {
    db,
    as,
    async addUser(email: string, confirmed = true): Promise<string> {
      const { rows } = await db.query<{ id: string }>("insert into auth.users (email, email_confirmed_at) values ($1, $2) returning id", [email, confirmed ? new Date() : null]);
      return rows[0].id;
    },
    /** Calls a function the way the browser does, as a signed in person. */
    async call(uid: string, name: string, args: Record<string, unknown> = {}): Promise<any> {
      const keys = Object.keys(args);
      const values = keys.map((key) => (args[key] !== null && typeof args[key] === "object" ? JSON.stringify(args[key]) : args[key]));
      const sql = `select public.${name}(${keys.map((key, index) => `${key} => $${index + 1}`).join(", ")}) as result`;
      return as("authenticated", uid, async (query) => (await query<{ result: unknown }>(sql, values)).rows[0].result);
    },
  };
}
