const { test } = require("node:test");
const assert = require("node:assert/strict");
const { isUniqueViolation } = require("../../src/auth/repository/userRepository");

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
