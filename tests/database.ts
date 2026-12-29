import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const MIGRATIONS = new URL("../supabase/migrations/", import.meta.url);

/** An in memory Postgres with the parts of Supabase the migrations rely on. */
export async function openDatabase() {
  const db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text, email_confirmed_at timestamptz);
    create table auth.identities (user_id uuid references auth.users (id) on delete cascade, provider text, identity_data jsonb);
    create function auth.jwt() returns jsonb language sql stable as $$ select jsonb_build_object('amr', jsonb_build_array(jsonb_build_object('method', current_setting('request.method', true)))) $$;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
    create schema vault;
    create table vault.decrypted_secrets (name text, decrypted_secret text);
    create schema net;
    create table net.sent (id bigint generated always as identity, url text, headers jsonb, body jsonb);
    create function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 2000) returns bigint
      language sql as $$ insert into net.sent (url, headers, body) values (url, headers, body) returning id $$;
    grant usage on schema auth, public to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;
  `);
  // This Postgres has no pg_net, so net.http_post above writes down each request instead of sending it.
  for (const file of readdirSync(MIGRATIONS).sort()) await db.exec(readFileSync(new URL(file, MIGRATIONS), "utf8").replace("create extension if not exists pg_net;", ""));
  let method = "otp";

  async function as<T>(role: "anon" | "authenticated", uid: string, work: (query: PGlite["query"]) => Promise<T>): Promise<T> {
    return db.transaction(async (tx) => {
      await tx.query("select set_config('request.uid', $1, true)", [uid]);
      await tx.query("select set_config('request.method', $1, true)", [method]);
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
    /** Later calls act as if the person signed in this way. */
    signInMethod(next: "otp" | "oauth" | "password") {
      method = next;
    },
    async linkGoogle(uid: string, email: string, organisation?: string) {
      const data = { email, ...(organisation && { custom_claims: { hd: organisation } }) };
      await db.query("insert into auth.identities values ($1, 'google', $2)", [uid, JSON.stringify(data)]);
    },
    async linkLinkedin(uid: string, name: string) {
      await db.query("insert into auth.identities values ($1, 'linkedin_oidc', $2)", [uid, JSON.stringify({ name, picture: "https://media.licdn.com/a.jpg" })]);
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
