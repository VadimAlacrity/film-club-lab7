import assert from "node:assert/strict";
import { test } from "node:test";
import { createApi, normalizeServer } from "./api.mjs";

const server = "http://127.0.0.1:8000";
const json = (body, status = 200) => Response.json(body, { status });

test("normalizes bare addresses and keeps API base paths", () => {
  assert.equal(normalizeServer("  127.0.0.1:8000/  "), server);
  assert.equal(normalizeServer("https://example.org/club///"), "https://example.org/club");
});

test("rejects malformed, unsupported and credential-bearing addresses", () => {
  for (const value of ["", "http://", "ftp://example.org", "http://me:secret@example.org", "http://example.org/?q=a"]) {
    assert.throws(() => normalizeServer(value));
  }
});

test("checks health and loads a film list", async () => {
  const replies = new Map([
    [server + "/health", { status: "ok" }],
    [server + "/api/films", [{ id: 1, title: "Прибытие", votes: 2 }]],
  ]);
  const api = createApi(server, async (url, options) => {
    assert.ok(replies.has(url));
    assert.equal(options.cache, "no-store");
    return json(replies.get(url));
  });
  await api.health();
  assert.equal((await api.films())[0].votes, 2);
});

test("adds a film and votes via JSON POST; accepts an empty 204", async () => {
  const calls = [];
  const api = createApi(server, async (url, options) => {
    assert.equal(options.method, "POST");
    assert.equal(options.headers["Content-Type"], "application/json");
    calls.push([url, JSON.parse(options.body)]);
    return calls.length === 1 ? json({ id: 7 }, 201) : new Response(null, { status: 204 });
  });
  await api.add("Дюна");
  assert.equal(await api.vote(7, "Анна"), undefined);
  assert.deepEqual(calls, [
    [server + "/api/films", { title: "Дюна" }],
    [server + "/api/films/7/votes", { voter: "Анна" }],
  ]);
});

test("returns the API message for a duplicate vote", async () => {
  const api = createApi(server, async () => json({ detail: "Имя уже использовано." }, 409));
  await assert.rejects(api.vote(1, "Анна"), /Имя уже использовано/);
});

test("explains network errors and rejects incompatible server responses", async () => {
  const offline = createApi(server, async () => { throw new TypeError("fetch failed"); });
  await assert.rejects(offline.health(), /Нет связи/);
  const wrongServer = createApi(server, async () => json({ status: "ready" }));
  await assert.rejects(wrongServer.health(), /не соответствует/);
  await assert.rejects(wrongServer.films(), /некорректный список/);
});
