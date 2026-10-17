const { test } = require("node:test");
const assert = require("node:assert/strict");
const { users, credentials } = require("../../src/db/schema");

// No live Postgres in this environment (see test/db/client.test.ts): getDb()
// is swapped for an in-memory fake BEFORE userRepository is first required,
// because the repository destructures getDb at load time. The fake mimics
// only what createUser uses — insert().values()[.returning()] and
// transaction() — with Postgres semantics: writes on `db` commit right away,
// writes on a transaction's `tx` commit only if the callback resolves.
type Row = Record<string, unknown>;
interface FakeDb {
  committed: Map<unknown, Row[]>;
  failOn: unknown;
  insert: (table: unknown) => { values: (v: Row) => Promise<Row[]> & { returning: () => Promise<Row[]> } };
  transaction: <T>(cb: (tx: FakeDb) => Promise<T>) => Promise<T>;
}

function createFakeDb(failOn: unknown): FakeDb {
  const committed = new Map<unknown, Row[]>();
  const writeTo = (store: Map<unknown, Row[]>) => (table: unknown) => ({
    values(v: Row) {
      const result = (async (): Promise<Row[]> => {
        if (table === failOn) throw new Error("simulated insert failure");
        const row = { id: `id-${(store.get(table)?.length ?? 0) + 1}`, ...v };
        store.set(table, [...(store.get(table) ?? []), row]);
        return [row];
      })();
      return Object.assign(result, { returning: () => result });
    },
  });
  const db: FakeDb = {
    committed,
    failOn,
    insert: writeTo(committed),
    async transaction(cb) {
      const pending = new Map<unknown, Row[]>();
      const result = await cb({ ...db, insert: writeTo(pending) });
      for (const [table, rows] of pending) committed.set(table, [...(committed.get(table) ?? []), ...rows]);
      return result;
    },
  };
  return db;
}

let fakeDb: FakeDb = createFakeDb(null);
require("../../src/db/client").getDb = () => fakeDb;

const { userRepository, isUniqueViolation } = require("../../src/auth/repository/userRepository");

const newUser = {
  username: "ana",
  email: "ana@example.com",
  firstName: "Ana",
  lastName: "Pérez",
  passwordHash: "hash",
};

test("createUser: si falla el insert de credenciales no queda un usuario huérfano", async () => {
  fakeDb = createFakeDb(credentials);
  await assert.rejects(userRepository.createUser(newUser), /simulated insert failure/);
  assert.equal(fakeDb.committed.get(users)?.length ?? 0, 0);
});

test("createUser: el camino feliz persiste el usuario y sus credenciales", async () => {
  fakeDb = createFakeDb(null);
  const user = await userRepository.createUser(newUser);
  assert.equal(user.username, "ana");
  assert.equal(fakeDb.committed.get(users)?.length, 1);
  assert.equal(fakeDb.committed.get(credentials)?.[0]?.userId, user.id);
});

// Error tal como lo devuelve el driver `postgres` cuando falla un UNIQUE.
function pgUniqueViolation(constraint: string) {
  return Object.assign(new Error(`duplicate key value violates unique constraint "${constraint}"`), {
    code: "23505",
    constraint_name: constraint,
  });
}

// drizzle-orm >= 0.44 lo envuelve así: el error de postgres queda en `.cause`.
function wrappedByDrizzle(cause: Error) {
  return Object.assign(new Error('Failed query: insert into "users" ...'), { cause });
}

test("detecta una violación de unicidad directa por la constraint del usuario", () => {
  const err = pgUniqueViolation("users_username_unique");
  assert.equal(isUniqueViolation(err, "username"), true);
  assert.equal(isUniqueViolation(err, "email"), false);
});

test("detecta la violación aunque drizzle la envuelva en err.cause (usuario repetido)", () => {
  const err = wrappedByDrizzle(pgUniqueViolation("users_username_unique"));
  assert.equal(isUniqueViolation(err, "username"), true);
  assert.equal(isUniqueViolation(err, "email"), false);
});

test("detecta la violación aunque drizzle la envuelva en err.cause (email repetido)", () => {
  const err = wrappedByDrizzle(pgUniqueViolation("users_email_unique"));
  assert.equal(isUniqueViolation(err, "email"), true);
  assert.equal(isUniqueViolation(err, "username"), false);
});

test("un error que no es de unicidad no se confunde, ni envuelto ni suelto", () => {
  const other = Object.assign(new Error("connection terminated"), { code: "57P01" });
  assert.equal(isUniqueViolation(other, "username"), false);
  assert.equal(isUniqueViolation(wrappedByDrizzle(other), "username"), false);
  assert.equal(isUniqueViolation(null, "username"), false);
  assert.equal(isUniqueViolation(undefined, "email"), false);
  assert.equal(isUniqueViolation(new Error("sin código"), "email"), false);
});
