import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import { criarServidor } from "../src/servidor.ts";
import { graficoSvg } from "../src/grafico.ts";
import { CENARIO_DEMO } from "../src/demo.ts";

let servidor: Server;
let base = "";

before(async () => {
  servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  const endereco = servidor.address();
  if (typeof endereco === "object" && endereco) base = `http://127.0.0.1:${endereco.port}`;
});

after(() => servidor.close());

test("health responde o contrato exato", async () => {
  const r = await fetch(`${base}/api/health`);
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { ok: true, agente: "ara953", porta: 9530 });
});

test("página é o relógio de bolso com ressalva de estimativa", async () => {
  const r = await fetch(`${base}/`);
  const html = await r.text();
  assert.equal(r.status, 200);
  assert.match(html, /Relógio de Bolso|relógio de bolso/);
  assert.match(html, /engrenagem/);
  assert.match(html, /bateria/);
  assert.match(html, /não é benchmark de hardware real/);
  assert.match(html, /127\.0\.0\.1:9530/);
});

test("demo via API traz os valores fixos", async () => {
  const r = await fetch(`${base}/api/demo`);
  const corpo = (await r.json()) as {
    base: { latenciaMsPorToken: number; energiaJPorToken: number };
    recomendacao: { nome: string };
  };
  assert.equal(corpo.base.latenciaMsPorToken, 37.04);
  assert.equal(corpo.base.energiaJPorToken, 1.7044);
  assert.equal(corpo.recomendacao.nome, "combinada econômica");
});

test("estimar via POST e erros 400/404/405", async () => {
  const r = await fetch(`${base}/api/estimar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cenario: { ...CENARIO_DEMO, bitsPorPeso: 4 } }),
  });
  assert.equal(r.status, 200);
  const corpo = (await r.json()) as { base: { latenciaMsPorToken: number } };
  assert.equal(corpo.base.latenciaMsPorToken, 19.54);

  const vazio = await fetch(`${base}/api/estimar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });
  assert.equal(vazio.status, 400);

  const invalido = await fetch(`${base}/api/estimar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cenario: { ...CENARIO_DEMO, batch: 0 } }),
  });
  assert.equal(invalido.status, 400);

  const nada = await fetch(`${base}/nada`);
  assert.equal(nada.status, 404);

  const metodo = await fetch(`${base}/api/estimar`);
  assert.equal(metodo.status, 405);
});

test("grafico determinístico com trade-off e orçamento", () => {
  const a = graficoSvg();
  assert.equal(a, graficoSvg());
  assert.match(a, /<svg/);
  assert.match(a, /37\.04 ms · 1\.7044 J/);
  assert.match(a, /orçamento 50 ms\/token/);
  assert.match(a, /não é benchmark/);
});
