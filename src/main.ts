import { readFileSync, writeFileSync } from "node:fs";
import { analisar, type Cenario } from "./inferencia.ts";
import { CENARIO_DEMO, imprimirResultado, resultadoDemo } from "./demo.ts";
import { graficoSvg } from "./grafico.ts";
import { servir, PORTA_PADRAO } from "./servidor.ts";

const VERSAO = "1.0.0";
const AJUDA = `ARA 953 — Inferência Eficiente (relógio de bolso)
Respostas rápidas gastando pouca energia: estimador ROTULADO de
latência/energia por token (batch, cache KV, quantização e
especulação simulada), trade-offs e orçamento. Modelo de brinquedo
com coeficientes fictícios/ajustáveis — NÃO é benchmark de hardware
real, não roda modelo nenhum e não mede sua máquina.

Uso:
  ./bin/ara953 demo                        cenário fictício da demo
  ./bin/ara953 estimar exemplo/cenario.json
                                           estima o seu cenário (JSON)
  ./bin/ara953 estimar                     estima o cenário da demo
  ./bin/ara953 grafico [arquivo]           mapa SVG latência × energia (padrão: stdout)
  ./bin/ara953 serve [--porta N]           relógio web em 127.0.0.1:9530
  ./bin/ara953 --version                   versão
  ./bin/ara953 --help                      esta ajuda

Formato do cenário (veja exemplo/cenario.json):
  {"modeloBilhoes":7,"bitsPorPeso":8,"tokensEntrada":512,
   "tokensSaida":256,"batch":1,"cacheKv":true,
   "especulacao":{"ativa":false,"rascunhoBilhoes":0.7,
     "taxaAceitacao":0.7,"tokensPorRodada":4},
   "hardware":{"larguraBandaGBs":200,"tflops":40,"potenciaW":45},
   "orcamento":{"latenciaMaxMsPorToken":50,"energiaMaxJPorToken":2}}
`;

function main(args: string[]): number {
  const [comando, ...resto] = args;
  try {
    switch (comando) {
      case undefined:
      case "--help":
      case "-h":
      case "help":
      case "ajuda":
        console.log(AJUDA);
        return 0;
      case "--version":
      case "version":
        console.log(`ara953 ${VERSAO}`);
        return 0;
      case "demo":
        imprimirResultado(resultadoDemo());
        return 0;
      case "estimar": {
        if (resto.length > 1) throw new Error("uso: estimar [arquivo.json]");
        const cenario = resto[0]
          ? (JSON.parse(readFileSync(resto[0], "utf-8")) as Cenario)
          : CENARIO_DEMO;
        imprimirResultado(analisar(cenario));
        return 0;
      }
      case "grafico": {
        const svg = graficoSvg();
        if (resto[0]) writeFileSync(resto[0], svg);
        else process.stdout.write(svg);
        return 0;
      }
      case "serve": {
        let porta = PORTA_PADRAO;
        for (let i = 0; i < resto.length; i++) {
          if (resto[i] === "--porta" && resto[i + 1]) {
            porta = Number(resto[i + 1]);
            if (!Number.isInteger(porta) || porta <= 0) throw new Error(`porta inválida: ${resto[i + 1]}`);
            i++;
          } else {
            throw new Error(`argumento desconhecido: ${resto[i]}`);
          }
        }
        servir(porta);
        return 0;
      }
      default:
        throw new Error(`comando desconhecido: ${comando} (tente --help)`);
    }
  } catch (e) {
    console.error(`erro: ${e instanceof Error ? e.message : String(e)}`);
    return 1;
  }
}

process.exitCode = main(process.argv.slice(2));
