import { test } from "node:test";
import assert from "node:assert/strict";
import {
  analisar,
  estimarCenario,
  tokensAceitosEsperados,
  AVISO,
} from "../src/inferencia.ts";
import { CENARIO_DEMO, resultadoDemo } from "../src/demo.ts";

test("demo: valores fixos da base 7B 8 bits", () => {
  const r = resultadoDemo();
  assert.equal(r.base.latenciaMsPorToken, 37.04);
  assert.equal(r.base.energiaJPorToken, 1.7044);
  assert.equal(r.base.tokensPorSegundo, 27);
  assert.equal(r.base.ttftMs, 214.2);
  assert.equal(r.base.tempoTotalS, 9.696);
  assert.equal(r.base.energiaTotalJ, 436.32);
  assert.equal(r.base.memoriaPesosGB, 7);
  assert.equal(r.base.componentes.leituraPesosMs, 35);
  assert.match(r.aviso, /NÃO é benchmark de hardware real/);
  assert.equal(r.aviso, AVISO);
});

test("demo: variantes, recomendação e orçamento fixos", () => {
  const r = resultadoDemo();
  assert.deepEqual(
    r.variantes.map((v) => v.nome),
    [
      "base 7B 8 bits",
      "batch 4",
      "quantização 4 bits",
      "sem cache KV",
      "especulação simulada",
      "combinada econômica",
    ],
  );
  const combinada = r.variantes[5];
  assert.equal(combinada.latenciaMsPorToken, 14.91);
  assert.equal(combinada.energiaJPorToken, 0.2012);
  assert.equal(combinada.pareto, true);
  assert.equal(combinada.dentroOrcamento, true);
  assert.equal(r.recomendacao.nome, "combinada econômica");
  assert.equal(r.orcamento.length, 4);
  assert.ok(r.orcamento.every((ch) => ch.ok));
  assert.equal(r.variantes[3].dentroOrcamento, false);
});

test("batch maior: energia/token cai, throughput sobe, latência não despenca", () => {
  const b1 = estimarCenario({ ...CENARIO_DEMO, batch: 1 });
  const b4 = estimarCenario({ ...CENARIO_DEMO, batch: 4 });
  assert.ok(b4.energiaJPorToken < b1.energiaJPorToken / 3);
  assert.ok(b4.throughputTotalTokensPorSegundo > b1.throughputTotalTokensPorSegundo * 3);
  assert.ok(b4.latenciaMsPorToken > b1.latenciaMsPorToken);
  assert.ok(b4.memoriaKvGB > b1.memoriaKvGB);
});

test("quantização 4 bits lê metade dos pesos e acelera", () => {
  const q8 = estimarCenario(CENARIO_DEMO);
  const q4 = estimarCenario({ ...CENARIO_DEMO, bitsPorPeso: 4 });
  assert.equal(q4.memoriaPesosGB, 3.5);
  assert.equal(q4.componentes.leituraPesosMs, 17.5);
  assert.ok(q4.latenciaMsPorToken < q8.latenciaMsPorToken);
  assert.ok(q4.energiaJPorToken < q8.energiaJPorToken);
});

test("sem cache KV reprocessa o contexto e fica muito mais lento", () => {
  const com = estimarCenario(CENARIO_DEMO);
  const sem = estimarCenario({ ...CENARIO_DEMO, cacheKv: false });
  assert.equal(sem.latenciaMsPorToken, 224.4);
  assert.ok(sem.latenciaMsPorToken > com.latenciaMsPorToken * 5);
  assert.equal(sem.memoriaKvGB, 0);
});

test("especulação: tokens aceitos esperados e ganho de latência", () => {
  assert.equal(tokensAceitosEsperados(0, 4), 1);
  assert.ok(Math.abs(tokensAceitosEsperados(0.7, 4) - 2.773) < 0.001);
  assert.ok(tokensAceitosEsperados(0.95, 4) < 5);
  assert.ok(tokensAceitosEsperados(0.95, 4) > tokensAceitosEsperados(0.7, 4));
  const base = estimarCenario(CENARIO_DEMO);
  const esp = estimarCenario({
    ...CENARIO_DEMO,
    especulacao: { ativa: true, rascunhoBilhoes: 0.7, taxaAceitacao: 0.7, tokensPorRodada: 4 },
  });
  assert.equal(esp.tokensAceitosPorRodada, 2.773);
  assert.ok(esp.latenciaMsPorToken < base.latenciaMsPorToken);
  assert.ok(esp.energiaJPorToken < base.energiaJPorToken);
});

test("especulação com aceitação zero não inventa ganho", () => {
  const esp = estimarCenario({
    ...CENARIO_DEMO,
    especulacao: { ativa: true, rascunhoBilhoes: 0.7, taxaAceitacao: 0, tokensPorRodada: 4 },
  });
  const base = estimarCenario(CENARIO_DEMO);
  assert.equal(esp.tokensAceitosPorRodada, 1);
  assert.ok(esp.latenciaMsPorToken > base.latenciaMsPorToken);
});

test("orçamento estourado é apontado com margem negativa", () => {
  const r = analisar({
    ...CENARIO_DEMO,
    orcamento: { latenciaMaxMsPorToken: 10, energiaMaxJPorToken: 0.5 },
  });
  assert.equal(r.orcamento.length, 2);
  assert.ok(r.orcamento.every((ch) => !ch.ok && ch.margemPct < 0));
  assert.match(r.recomendacao.motivo, /nenhuma variante cabe|menor energia/);
});

test("sem orçamento: dentroOrcamento é null e recomendação é a mais econômica", () => {
  const r = analisar({ ...CENARIO_DEMO, orcamento: undefined });
  assert.deepEqual(r.orcamento, []);
  assert.ok(r.variantes.every((v) => v.dentroOrcamento === null));
  assert.equal(r.recomendacao.nome, "combinada econômica");
});

test("sensibilidade ao batch: energia/token monotônica decrescente", () => {
  const r = resultadoDemo();
  assert.deepEqual(
    r.sensibilidadeBatch.map((p) => p.batch),
    [1, 2, 4, 8, 16, 32],
  );
  for (let i = 1; i < r.sensibilidadeBatch.length; i++) {
    assert.ok(r.sensibilidadeBatch[i].energiaJPorToken < r.sensibilidadeBatch[i - 1].energiaJPorToken);
    assert.ok(
      r.sensibilidadeBatch[i].throughputTotalTokensPorSegundo >
        r.sensibilidadeBatch[i - 1].throughputTotalTokensPorSegundo,
    );
  }
});

test("cenário inválido é erro claro", () => {
  assert.throws(() => estimarCenario({ ...CENARIO_DEMO, modeloBilhoes: 0 }), /modeloBilhoes/);
  assert.throws(() => estimarCenario({ ...CENARIO_DEMO, batch: 0 }), /batch/);
  assert.throws(() => estimarCenario({ ...CENARIO_DEMO, tokensSaida: 1.5 }), /tokensSaida/);
  assert.throws(
    () =>
      estimarCenario({
        ...CENARIO_DEMO,
        especulacao: { ativa: true, rascunhoBilhoes: 0.7, taxaAceitacao: 1.5, tokensPorRodada: 4 },
      }),
    /taxaAceitacao/,
  );
  assert.throws(
    () => estimarCenario({ ...CENARIO_DEMO, hardware: { potenciaW: -1 } }),
    /potenciaW/,
  );
});

test("hardware mais rápido e econômico melhora as duas réguas", () => {
  const base = estimarCenario(CENARIO_DEMO);
  const melhor = estimarCenario({
    ...CENARIO_DEMO,
    hardware: { larguraBandaGBs: 400, tflops: 80, potenciaW: 30 },
  });
  assert.ok(melhor.latenciaMsPorToken < base.latenciaMsPorToken);
  assert.ok(melhor.energiaJPorToken < base.energiaJPorToken);
});
