import test from "node:test";
import assert from "node:assert/strict";
import { figuresFrom } from "../lib/open-last.ts";
import { BudgetSync } from "../lib/budget-sync.ts";
import { emptyBudget } from "../lib/budget.ts";

test("the age of the figures is said in plain words", () => {
  const now = new Date(2027, 0, 2, 8, 0);
  assert.equal(figuresFrom(new Date(2027, 0, 2, 7, 5).toISOString(), now), "Chiffres de 7 h 05");
  assert.equal(figuresFrom(new Date(2027, 0, 1, 21, 40).toISOString(), now), "Chiffres d’hier à 21 h 40");
  assert.equal(figuresFrom(new Date(2026, 11, 28, 9, 0).toISOString(), now), "Chiffres du 28 décembre à 9 h 00");
});
const reply = (body, status = 200) => new Response(JSON.stringify(body), { status });
test("the last figures behave like a tab left open: a newer server version still wins", async () => {
  const sent = [];
  const sync = new BudgetSync(async (_url, options) => {
    if (options.method === "PUT") {
      sent.push(JSON.parse(options.body).revision);
      return reply({ error: "conflit" }, 409);
    }
    return reply({ budget: emptyBudget("Serveur"), revision: 9 });
  });
  const last = emptyBudget("Hier");
  assert.equal(sync.seed(last, 4), true);
  assert.deepEqual(sync.known(), { revision: 4 });
  await assert.rejects(sync.save(emptyBudget("Modifié")), (e) => e.status === 409);
  assert.deepEqual(sent, [4]);
  assert.equal(sync.getBaseline().name, "Hier");
  assert.equal((await sync.load()).budget.name, "Serveur");
  assert.deepEqual(sync.known(), { revision: 9 });
});
test("the last figures never replace what the server already said", async () => {
  const sync = new BudgetSync(async () => reply({ budget: null, revision: 0 }));
  const loading = sync.load();
  assert.equal(sync.seed(emptyBudget("Hier"), 4), true, "allowed while the first answer is on its way");
  assert.deepEqual(await loading, { budget: null });
  assert.equal(sync.known(), null);
  assert.equal(sync.seed(emptyBudget("Hier"), 4), false);
});
test("a refused session never lets the last figures in", async () => {
  const sync = new BudgetSync(async () => reply({ error: "Session" }, 401));
  await assert.rejects(sync.load());
  assert.equal(sync.seed(emptyBudget("Hier"), 4), false);
});
