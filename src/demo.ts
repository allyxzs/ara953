import { analisar, type Cenario, type Resultado } from "./inferencia.ts";

// Cenário fictício e fixo da demonstração (determinístico, offline).
// Hardware de brinquedo rotulado: 200 GB/s, 40 TFLOPS, 45 W.
export const CENARIO_DEMO: Cenario = {
  nome: "base 7B 8 bits",
  modeloBilhoes: 7,
  bitsPorPeso: 8,
  tokensEntrada: 512,
  tokensSaida: 256,
  batch: 1,
  cacheKv: true,
  especulacao: { ativa: false, rascunhoBilhoes: 0.7, taxaAceitacao: 0.7, tokensPorRodada: 4 },
  hardware: { larguraBandaGBs: 200, tflops: 40, potenciaW: 45 },
  orcamento: {
    latenciaMaxMsPorToken: 50,
    energiaMaxJPorToken: 2,
    energiaTotalMaxJ: 600,
    tempoTotalMaxS: 12,
  },
};

export function resultadoDemo(): Resultado {
  return analisar(CENARIO_DEMO);
}

function sinal(pct: number): string {
  return `${pct > 0 ? "+" : ""}${pct.toFixed(1)}%`;
}

export function imprimirResultado(r: Resultado): void {
  const b = r.base;
  const c = r.cenario;
  console.log("ARA 953 — Inferência Eficiente (relógio de bolso)");
  console.log(r.aviso);
  console.log();
  console.log(
    `cenário: ${c.nome} · modelo ${c.modeloBilhoes}B em ${c.bitsPorPeso} bits · ` +
      `entrada ${c.tokensEntrada} tokens · saída ${c.tokensSaida} tokens · batch ${c.batch} · ` +
      `cache KV ${c.cacheKv ? "ligado" : "desligado"} · especulação ${c.especulacao.ativa ? "ligada" : "desligada"}`,
  );
  console.log(
    `hardware de brinquedo: ${c.hardware.larguraBandaGBs} GB/s · ${c.hardware.tflops} TFLOPS · ${c.hardware.potenciaW} W`,
  );
  console.log(`latencia_ms_por_token: ${b.latenciaMsPorToken.toFixed(2)}`);
  console.log(`energia_j_por_token: ${b.energiaJPorToken.toFixed(4)}`);
  console.log(`tokens_por_segundo: ${b.tokensPorSegundo.toFixed(2)}`);
  console.log(`throughput_total_tokens_por_segundo: ${b.throughputTotalTokensPorSegundo.toFixed(2)}`);
  console.log(`ttft_ms: ${b.ttftMs.toFixed(2)}`);
  console.log(`tempo_total_s: ${b.tempoTotalS.toFixed(3)}`);
  console.log(`energia_total_j: ${b.energiaTotalJ.toFixed(2)}`);
  console.log(
    `memoria_pesos_gb: ${b.memoriaPesosGB.toFixed(3)} · memoria_kv_gb: ${b.memoriaKvGB.toFixed(3)}`,
  );
  console.log(
    `componentes do passo (ms): leitura de pesos ${b.componentes.leituraPesosMs.toFixed(2)} · ` +
      `KV ${b.componentes.kvMs.toFixed(2)} · computo ${b.componentes.computoMs.toFixed(2)} · ` +
      `overhead ${b.componentes.overheadMs.toFixed(2)}`,
  );
  if (b.tokensAceitosPorRodada !== null) {
    console.log(`tokens_aceitos_por_rodada: ${b.tokensAceitosPorRodada.toFixed(3)}`);
  }
  console.log();
  console.log("variantes (trade-offs, mesma régua de brinquedo):");
  for (const v of r.variantes) {
    const marcas = [
      v.pareto ? "Pareto" : null,
      v.dentroOrcamento === true ? "dentro do orçamento" : v.dentroOrcamento === false ? "fora do orçamento" : null,
    ]
      .filter(Boolean)
      .join(" · ");
    console.log(
      `- ${v.nome} | latencia ${v.latenciaMsPorToken.toFixed(2)} ms/token (${sinal(v.deltaLatenciaPct)}) | ` +
        `energia ${v.energiaJPorToken.toFixed(4)} J/token (${sinal(v.deltaEnergiaPct)}) | ` +
        `throughput ${v.throughputTotalTokensPorSegundo.toFixed(2)} tokens/s${marcas ? ` | ${marcas}` : ""}`,
    );
    console.log(`  nota: ${v.nota}`);
  }
  console.log();
  if (r.orcamento.length > 0) {
    console.log("orçamento (cenário base):");
    for (const ch of r.orcamento) {
      console.log(
        `- ${ch.item}: ${ch.valor} ${ch.unidade} de ${ch.limite} ${ch.unidade} — ` +
          `${ch.ok ? "OK" : "ESTOURA"} (margem ${sinal(ch.margemPct)})`,
      );
    }
    console.log();
  }
  console.log("sensibilidade ao batch (latência × energia/token × throughput total):");
  for (const p of r.sensibilidadeBatch) {
    console.log(
      `- batch ${p.batch} | latencia ${p.latenciaMsPorToken.toFixed(2)} ms/token | ` +
        `energia ${p.energiaJPorToken.toFixed(4)} J/token | throughput ${p.throughputTotalTokensPorSegundo.toFixed(2)} tokens/s | ` +
        `KV ${p.memoriaKvGB.toFixed(3)} GB`,
    );
  }
  console.log();
  console.log(`variante_recomendada: ${r.recomendacao.nome}`);
  console.log(`motivo: ${r.recomendacao.motivo}`);
}
