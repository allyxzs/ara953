// ARA 953 — Inferência Eficiente: núcleo local e determinístico.
//
// Estimador ROTULADO de latência/energia por token: um modelo de
// brinquedo (roofline simplificado memória × computo) para comparar
// batch, cache KV, quantização e especulação simulada e conferir um
// orçamento. NÃO é benchmark de hardware real: os coeficientes são
// fictícios/ajustáveis e nenhum modelo de verdade roda aqui.
// Só biblioteca padrão do Node, zero dependências, sem rede.

export interface Hardware {
  larguraBandaGBs: number;
  tflops: number;
  potenciaW: number;
}

export interface Especulacao {
  ativa: boolean;
  rascunhoBilhoes: number;
  taxaAceitacao: number;
  tokensPorRodada: number;
  bitsRascunho?: number;
}

export interface Orcamento {
  latenciaMaxMsPorToken?: number;
  energiaMaxJPorToken?: number;
  energiaTotalMaxJ?: number;
  tempoTotalMaxS?: number;
}

export interface Cenario {
  nome?: string;
  modeloBilhoes: number;
  bitsPorPeso: number;
  tokensEntrada: number;
  tokensSaida: number;
  batch: number;
  cacheKv: boolean;
  especulacao?: Especulacao;
  hardware?: Partial<Hardware>;
  orcamento?: Orcamento;
  kvKbPorToken?: number;
}

export interface CenarioNormalizado {
  nome: string;
  modeloBilhoes: number;
  bitsPorPeso: number;
  tokensEntrada: number;
  tokensSaida: number;
  batch: number;
  cacheKv: boolean;
  especulacao: Especulacao;
  hardware: Hardware;
  orcamento: Orcamento;
  kvKbPorToken: number;
}

export interface Componentes {
  leituraPesosMs: number;
  kvMs: number;
  computoMs: number;
  overheadMs: number;
}

export interface Estimativa {
  nome: string;
  latenciaMsPorToken: number;
  energiaJPorToken: number;
  energiaDecodeJPorToken: number;
  tokensPorSegundo: number;
  throughputTotalTokensPorSegundo: number;
  ttftMs: number;
  tempoTotalS: number;
  energiaTotalJ: number;
  passoDecodeMs: number;
  tokensAceitosPorRodada: number | null;
  memoriaPesosGB: number;
  memoriaKvGB: number;
  componentes: Componentes;
}

export interface Variante extends Estimativa {
  deltaLatenciaPct: number;
  deltaEnergiaPct: number;
  pareto: boolean;
  dentroOrcamento: boolean | null;
  nota: string;
}

export interface ChecagemOrcamento {
  item: string;
  limite: number;
  valor: number;
  unidade: string;
  ok: boolean;
  margemPct: number;
}

export interface PontoBatch {
  batch: number;
  latenciaMsPorToken: number;
  energiaJPorToken: number;
  throughputTotalTokensPorSegundo: number;
  memoriaKvGB: number;
}

export interface Resultado {
  cenario: CenarioNormalizado;
  base: Estimativa;
  variantes: Variante[];
  orcamento: ChecagemOrcamento[];
  recomendacao: { nome: string; motivo: string };
  sensibilidadeBatch: PontoBatch[];
  aviso: string;
}

export const AVISO =
  "Estimativa rotulada de um modelo de brinquedo (roofline simplificado, " +
  "coeficientes fictícios/ajustáveis): NÃO é benchmark de hardware real, " +
  "não roda modelo nenhum e não mede sua máquina. Use para comparar " +
  "trade-offs e orçamento; para decidir, meça no hardware de verdade.";

export const HARDWARE_PADRAO: Hardware = {
  larguraBandaGBs: 200,
  tflops: 40,
  potenciaW: 45,
};

const OVERHEAD_MS = 0.4;

function arred(valor: number, casas: number): number {
  const fator = 10 ** casas;
  return Math.round(valor * fator) / fator;
}

function numeroPositivo(valor: unknown, campo: string, maximo: number): number {
  if (typeof valor !== "number" || !Number.isFinite(valor) || valor <= 0 || valor > maximo) {
    throw new Error(`campo '${campo}' deve ser número entre 0 (exclusivo) e ${maximo}`);
  }
  return valor;
}

function inteiroEntre(valor: unknown, campo: string, minimo: number, maximo: number): number {
  if (typeof valor !== "number" || !Number.isInteger(valor) || valor < minimo || valor > maximo) {
    throw new Error(`campo '${campo}' deve ser inteiro entre ${minimo} e ${maximo}`);
  }
  return valor;
}

export function normalizarCenario(bruto: Cenario): CenarioNormalizado {
  if (!bruto || typeof bruto !== "object") {
    throw new Error("cenário ausente: envie um objeto JSON com o cenário");
  }
  const modeloBilhoes = numeroPositivo(bruto.modeloBilhoes, "modeloBilhoes", 2000);
  const bitsPorPeso = numeroPositivo(bruto.bitsPorPeso, "bitsPorPeso", 32);
  const tokensEntrada = inteiroEntre(bruto.tokensEntrada, "tokensEntrada", 1, 1000000);
  const tokensSaida = inteiroEntre(bruto.tokensSaida, "tokensSaida", 1, 1000000);
  const batch = inteiroEntre(bruto.batch, "batch", 1, 256);
  if (typeof bruto.cacheKv !== "boolean") {
    throw new Error("campo 'cacheKv' deve ser true ou false");
  }
  const espBruta = bruto.especulacao ?? {
    ativa: false,
    rascunhoBilhoes: Math.max(0.1, arred(modeloBilhoes / 10, 2)),
    taxaAceitacao: 0.7,
    tokensPorRodada: 4,
  };
  const especulacao: Especulacao = {
    ativa: espBruta.ativa === true,
    rascunhoBilhoes: numeroPositivo(espBruta.rascunhoBilhoes, "especulacao.rascunhoBilhoes", 2000),
    taxaAceitacao: espBruta.taxaAceitacao,
    tokensPorRodada: inteiroEntre(espBruta.tokensPorRodada, "especulacao.tokensPorRodada", 1, 16),
    bitsRascunho: espBruta.bitsRascunho,
  };
  if (
    typeof especulacao.taxaAceitacao !== "number" ||
    !Number.isFinite(especulacao.taxaAceitacao) ||
    especulacao.taxaAceitacao < 0 ||
    especulacao.taxaAceitacao > 0.99
  ) {
    throw new Error("campo 'especulacao.taxaAceitacao' deve estar entre 0 e 0.99");
  }
  if (especulacao.bitsRascunho !== undefined) {
    numeroPositivo(especulacao.bitsRascunho, "especulacao.bitsRascunho", 32);
  }
  const hwBruto = bruto.hardware ?? {};
  const hardware: Hardware = {
    larguraBandaGBs: numeroPositivo(
      hwBruto.larguraBandaGBs ?? HARDWARE_PADRAO.larguraBandaGBs,
      "hardware.larguraBandaGBs",
      100000,
    ),
    tflops: numeroPositivo(hwBruto.tflops ?? HARDWARE_PADRAO.tflops, "hardware.tflops", 100000),
    potenciaW: numeroPositivo(hwBruto.potenciaW ?? HARDWARE_PADRAO.potenciaW, "hardware.potenciaW", 100000),
  };
  const orcBruto = bruto.orcamento ?? {};
  const orcamento: Orcamento = {};
  const camposOrc: (keyof Orcamento)[] = [
    "latenciaMaxMsPorToken",
    "energiaMaxJPorToken",
    "energiaTotalMaxJ",
    "tempoTotalMaxS",
  ];
  for (const campo of camposOrc) {
    if (orcBruto[campo] !== undefined) {
      orcamento[campo] = numeroPositivo(orcBruto[campo], `orcamento.${campo}`, 1e12);
    }
  }
  // KV típico de brinquedo: 512 KB/token num modelo de 7B, escalando
  // com a raiz do tamanho (ajustável via kvKbPorToken).
  const kvKbPorToken =
    bruto.kvKbPorToken !== undefined
      ? numeroPositivo(bruto.kvKbPorToken, "kvKbPorToken", 1e7)
      : arred(512 * Math.sqrt(modeloBilhoes / 7), 2);
  return {
    nome: typeof bruto.nome === "string" && bruto.nome.trim() !== "" ? bruto.nome.trim() : "base",
    modeloBilhoes,
    bitsPorPeso,
    tokensEntrada,
    tokensSaida,
    batch,
    cacheKv: bruto.cacheKv,
    especulacao,
    hardware,
    orcamento,
    kvKbPorToken,
  };
}

// Tokens esperados por rodada de especulação (inclui o token bônus da
// verificação): E = (1 - a^(k+1)) / (1 - a); com a = 0, E = 1.
export function tokensAceitosEsperados(taxaAceitacao: number, tokensPorRodada: number): number {
  if (taxaAceitacao <= 0) return 1;
  return (1 - taxaAceitacao ** (tokensPorRodada + 1)) / (1 - taxaAceitacao);
}

interface Passo {
  ms: number;
  componentes: Componentes;
  memoriaPesosGB: number;
  memoriaKvGB: number;
}

// Um passo de decode no roofline de brinquedo:
//   memória  = ler os pesos (uma vez por passo, batch divide a conta)
//              + ler o KV do contexto médio (se houver cache);
//   computo  = 2·N FLOPs por token e sequência; SEM cache KV, cada
//              passo reprocessa o contexto inteiro: 2·N·contexto.
//   passo    = max(memória, computo) + overhead fixo.
function passoDecode(
  c: CenarioNormalizado,
  modeloBilhoes: number,
  bitsPorPeso: number,
  kvKbPorToken: number,
  posicoesComputo: number,
): Passo {
  const contextoMedio = c.tokensEntrada + c.tokensSaida / 2;
  const memoriaPesosGB = (modeloBilhoes * bitsPorPeso) / 8;
  const leituraPesosMs = (memoriaPesosGB / c.hardware.larguraBandaGBs) * 1000;
  const kvLidoGB = c.cacheKv ? (kvKbPorToken * contextoMedio * c.batch) / 1e6 : 0;
  const kvMs = (kvLidoGB / c.hardware.larguraBandaGBs) * 1000;
  const computoMs = c.cacheKv
    ? (2 * modeloBilhoes * c.batch * posicoesComputo) / c.hardware.tflops
    : (2 * modeloBilhoes * contextoMedio * c.batch) / c.hardware.tflops;
  const ms = Math.max(leituraPesosMs + kvMs, computoMs) + OVERHEAD_MS;
  const memoriaKvGB = c.cacheKv
    ? (kvKbPorToken * (c.tokensEntrada + c.tokensSaida) * c.batch) / 1e6
    : 0;
  return {
    ms,
    componentes: {
      leituraPesosMs: arred(leituraPesosMs, 3),
      kvMs: arred(kvMs, 3),
      computoMs: arred(computoMs, 3),
      overheadMs: OVERHEAD_MS,
    },
    memoriaPesosGB: arred(memoriaPesosGB, 3),
    memoriaKvGB: arred(memoriaKvGB, 3),
  };
}

export function estimarCenario(bruto: Cenario, nome?: string): Estimativa {
  const c = normalizarCenario(bruto);
  const passo = passoDecode(c, c.modeloBilhoes, c.bitsPorPeso, c.kvKbPorToken, 1);
  // Prefill (TTFT): computo de todos os tokens de entrada + ler os pesos.
  const ttftMs =
    passo.componentes.leituraPesosMs +
    (2 * c.modeloBilhoes * c.tokensEntrada * c.batch) / c.hardware.tflops;

  let latenciaMsPorToken: number;
  let passoDecodeMs: number;
  let decodeMs: number;
  let aceitos: number | null = null;
  if (c.especulacao.ativa) {
    const esp = c.especulacao;
    const kvRascunho = c.kvKbPorToken * Math.sqrt(esp.rascunhoBilhoes / c.modeloBilhoes);
    const passoRascunho = passoDecode(
      c,
      esp.rascunhoBilhoes,
      esp.bitsRascunho ?? c.bitsPorPeso,
      kvRascunho,
      1,
    );
    // Verificação: lê os pesos uma vez, computa k+1 posições de uma vez.
    const verificacao = passoDecode(
      c,
      c.modeloBilhoes,
      c.bitsPorPeso,
      c.kvKbPorToken,
      esp.tokensPorRodada + 1,
    );
    const rodadaMs = esp.tokensPorRodada * passoRascunho.ms + verificacao.ms;
    aceitos = tokensAceitosEsperados(esp.taxaAceitacao, esp.tokensPorRodada);
    latenciaMsPorToken = rodadaMs / aceitos;
    passoDecodeMs = rodadaMs;
    decodeMs = Math.ceil(c.tokensSaida / aceitos) * rodadaMs;
  } else {
    latenciaMsPorToken = passo.ms;
    passoDecodeMs = passo.ms;
    decodeMs = c.tokensSaida * passo.ms;
  }

  const tempoTotalS = (ttftMs + decodeMs) / 1000;
  const energiaTotalJ = c.hardware.potenciaW * tempoTotalS;
  const energiaDecodeJ = (c.hardware.potenciaW * decodeMs) / 1000;
  const tokensGerados = c.batch * c.tokensSaida;
  return {
    nome: nome ?? c.nome,
    latenciaMsPorToken: arred(latenciaMsPorToken, 2),
    energiaJPorToken: arred(energiaTotalJ / tokensGerados, 4),
    energiaDecodeJPorToken: arred(energiaDecodeJ / tokensGerados, 4),
    tokensPorSegundo: arred(1000 / latenciaMsPorToken, 2),
    throughputTotalTokensPorSegundo: arred((c.batch * 1000) / latenciaMsPorToken, 2),
    ttftMs: arred(ttftMs, 2),
    tempoTotalS: arred(tempoTotalS, 3),
    energiaTotalJ: arred(energiaTotalJ, 2),
    passoDecodeMs: arred(passoDecodeMs, 2),
    tokensAceitosPorRodada: aceitos === null ? null : arred(aceitos, 3),
    memoriaPesosGB: passo.memoriaPesosGB,
    memoriaKvGB: passo.memoriaKvGB,
    componentes: passo.componentes,
  };
}

function checarOrcamento(est: Estimativa, orcamento: Orcamento): ChecagemOrcamento[] {
  const itens: { item: string; limite?: number; valor: number; unidade: string }[] = [
    { item: "latência por token", limite: orcamento.latenciaMaxMsPorToken, valor: est.latenciaMsPorToken, unidade: "ms/token" },
    { item: "energia por token", limite: orcamento.energiaMaxJPorToken, valor: est.energiaJPorToken, unidade: "J/token" },
    { item: "energia total", limite: orcamento.energiaTotalMaxJ, valor: est.energiaTotalJ, unidade: "J" },
    { item: "tempo total", limite: orcamento.tempoTotalMaxS, valor: est.tempoTotalS, unidade: "s" },
  ];
  return itens
    .filter((i) => i.limite !== undefined)
    .map((i) => ({
      item: i.item,
      limite: i.limite as number,
      valor: i.valor,
      unidade: i.unidade,
      ok: i.valor <= (i.limite as number),
      margemPct: arred((((i.limite as number) - i.valor) / (i.limite as number)) * 100, 1),
    }));
}

function especulacaoPadrao(c: CenarioNormalizado): Especulacao {
  return c.especulacao.ativa
    ? c.especulacao
    : {
        ativa: true,
        rascunhoBilhoes: Math.max(0.1, arred(c.modeloBilhoes / 10, 2)),
        taxaAceitacao: 0.7,
        tokensPorRodada: 4,
      };
}

export function analisar(bruto: Cenario): Resultado {
  const c = normalizarCenario(bruto);
  const base = estimarCenario(c, c.nome);

  const definicoes: { nome: string; cenario: Cenario; nota: string }[] = [
    { nome: c.nome, cenario: c, nota: "cenário como você descreveu" },
  ];
  if (c.batch < 64) {
    definicoes.push({
      nome: `batch ${Math.min(64, c.batch * 4)}`,
      cenario: { ...c, batch: Math.min(64, c.batch * 4) },
      nota: "batch maior divide a leitura dos pesos: energia/token cai, latência por token pode subir um pouco (KV maior)",
    });
  }
  if (c.bitsPorPeso > 4) {
    definicoes.push({
      nome: "quantização 4 bits",
      cenario: { ...c, bitsPorPeso: 4 },
      nota: "pesos menores leem mais rápido; efeito na qualidade NÃO é medido aqui — valide no seu modelo",
    });
  }
  definicoes.push(
    c.cacheKv
      ? {
          nome: "sem cache KV",
          cenario: { ...c, cacheKv: false },
          nota: "comparação: sem cache, cada passo reprocessa o contexto inteiro",
        }
      : {
          nome: "com cache KV",
          cenario: { ...c, cacheKv: true },
          nota: "cache KV evita reprocessar o contexto a cada token; custa memória",
        },
  );
  if (!c.especulacao.ativa) {
    definicoes.push({
      nome: "especulação simulada",
      cenario: { ...c, especulacao: especulacaoPadrao(c) },
      nota: "rascunho pequeno propõe, modelo grande verifica; aqui é só simulação com taxa de aceitação assumida",
    });
  }
  definicoes.push({
    nome: "combinada econômica",
    cenario: {
      ...c,
      bitsPorPeso: Math.min(c.bitsPorPeso, 4),
      batch: Math.min(64, Math.max(c.batch, c.batch * 4)),
      cacheKv: true,
      especulacao: especulacaoPadrao(c),
    },
    nota: "4 bits + batch maior + cache KV + especulação ao mesmo tempo",
  });

  const estimativas = definicoes.map((d) => estimarCenario(d.cenario, d.nome));
  const temOrcamento = Object.keys(c.orcamento).length > 0;
  const variantes: Variante[] = definicoes.map((d, i) => {
    const est = estimativas[i];
    const dominada = estimativas.some(
      (outra, j) =>
        j !== i &&
        outra.latenciaMsPorToken <= est.latenciaMsPorToken &&
        outra.energiaJPorToken <= est.energiaJPorToken &&
        (outra.latenciaMsPorToken < est.latenciaMsPorToken ||
          outra.energiaJPorToken < est.energiaJPorToken),
    );
    return {
      ...est,
      deltaLatenciaPct: arred(((est.latenciaMsPorToken - base.latenciaMsPorToken) / base.latenciaMsPorToken) * 100, 1),
      deltaEnergiaPct: arred(((est.energiaJPorToken - base.energiaJPorToken) / base.energiaJPorToken) * 100, 1),
      pareto: !dominada,
      dentroOrcamento: temOrcamento
        ? checarOrcamento(est, c.orcamento).every((ch) => ch.ok)
        : null,
      nota: d.nota,
    };
  });

  const dentro = variantes.filter((v) => v.dentroOrcamento === true);
  const candidatas = dentro.length > 0 ? dentro : variantes;
  const melhor = [...candidatas].sort(
    (a, b) =>
      a.energiaJPorToken - b.energiaJPorToken ||
      a.latenciaMsPorToken - b.latenciaMsPorToken ||
      a.nome.localeCompare(b.nome),
  )[0];
  const motivo =
    dentro.length > 0
      ? `menor energia por token entre as variantes dentro do orçamento (${melhor.energiaJPorToken} J/token, ${melhor.latenciaMsPorToken} ms/token) — estimativa rotulada, confira medindo`
      : temOrcamento
        ? `nenhuma variante cabe no orçamento; esta é a de menor energia por token (${melhor.energiaJPorToken} J/token) — estimativa rotulada, confira medindo`
        : `menor energia por token entre as variantes (${melhor.energiaJPorToken} J/token, ${melhor.latenciaMsPorToken} ms/token) — estimativa rotulada, confira medindo`;

  const sensibilidadeBatch: PontoBatch[] = [1, 2, 4, 8, 16, 32].map((batch) => {
    const est = estimarCenario({ ...c, batch }, `batch ${batch}`);
    return {
      batch,
      latenciaMsPorToken: est.latenciaMsPorToken,
      energiaJPorToken: est.energiaJPorToken,
      throughputTotalTokensPorSegundo: est.throughputTotalTokensPorSegundo,
      memoriaKvGB: est.memoriaKvGB,
    };
  });

  return {
    cenario: c,
    base,
    variantes,
    orcamento: checarOrcamento(base, c.orcamento),
    recomendacao: { nome: melhor.nome, motivo },
    sensibilidadeBatch,
    aviso: AVISO,
  };
}
