<p align="center">
  <img src="assets/demo.gif" width="820" alt="Relógio de bolso de latão: engrenagens giram, ponteiros de latência e energia varrem o mostrador, a bateria drena até a folga do orçamento e a caderneta revela as variantes">
</p>

<p align="center">
  <img src="assets/logo.svg" width="96" alt="Relógio de bolso de latão com engrenagens à mostra, ponteiros vermelho e verde e medidor de bateria">
</p>

<h1 align="center">ARA 953 — Inferência Eficiente</h1>

<p align="center"><em>Respostas rápidas gastando pouca energia — o relógio de bolso que estima antes de gastar a bateria.</em></p>

<p align="center">
  <img src="assets/print.png" width="820" alt="Relógio de bolso com engrenagens, ponteiros e medidor de bateria ao lado da caderneta de variantes da demo">
</p>

A **Inferência Eficiente** é um **estimador rotulado de latência e
energia por token** para você comparar, antes de rodar qualquer coisa,
os trade-offs de **batch**, **cache KV**, **quantização** e
**especulação simulada** — e conferir se o cenário cabe no seu
**orçamento** de ms/token, J/token, joules totais e segundos. Tudo
**100% na sua máquina**, em TypeScript só com a biblioteca padrão do
Node 22+.

> **Ressalva explícita — estimativa rotulada:** isto é um **modelo de
> brinquedo** (roofline simplificado memória × computo, com
> coeficientes fictícios/ajustáveis). **Não é benchmark de hardware
> real**, não roda modelo nenhum e não mede a sua máquina. Os números
> servem para comparar estratégias na mesma régua e enxergar ordens de
> grandeza; para decidir de verdade, **meça no hardware real**. O
> efeito da quantização na qualidade, por exemplo, não é medido aqui.

É o agente **953** da família ARA (9xx — Inteligência & Pesquisa).

## A demonstração

`./bin/ara953 demo` estima um cenário fictício e fixo — modelo de
**7B em 8 bits**, 512 tokens de entrada, 256 de saída, batch 1, cache
KV ligado, hardware de brinquedo de 200 GB/s, 40 TFLOPS e 45 W —
sempre com os mesmos valores:

- **latência: 37,04 ms/token** (27,00 tokens/s) · **energia:
  1,7044 J/token** · TTFT de 214,20 ms · tempo total de 9,696 s ·
  energia total de **436,32 J** (sobram 27% do orçamento de 600 J —
  é o medidor de bateria do relógio).
- O passo de decode é dominado pela **leitura dos pesos** (35,00 ms
  dos 37,04 ms): é por isso que batch e quantização mexem tanto na
  conta.

| Variante | Latência (ms/token) | Energia (J/token) | Leitura |
|---|---|---|---|
| base 7B 8 bits | 37,04 | 1,7044 | cenário como descrito |
| batch 4 | 41,95 (+13,3%) | 0,5050 (−70,4%) | latência sobe um pouco, energia/token despenca |
| quantização 4 bits | 19,54 (−47,2%) | 0,9138 (−46,4%) | metade dos bytes para ler |
| sem cache KV | 224,40 (+505,8%) | 10,1357 (+494,7%) | reprocessa o contexto a cada token |
| especulação simulada | 19,73 (−46,7%) | 0,9320 (−45,3%) | rascunho de 0,7B, aceitação assumida de 0,70 |
| **combinada econômica** | **14,91 (−59,7%)** | **0,2012 (−88,2%)** | 4 bits + batch 4 + cache KV + especulação |

A base cabe no orçamento da demo (50 ms/token, 2 J/token, 600 J,
12 s) com margens de +25,9%, +14,8%, +27,3% e +19,2%. A **variante
recomendada** é a combinada econômica: menor energia por token entre
as que cabem no orçamento, e única na frente de Pareto desta régua.

<p align="center">
  <img src="assets/grafico.svg" width="820" alt="Mapa de trade-off latência × energia das variantes da demo em escala log, com linhas de orçamento e frente de Pareto">
</p>

## Como a estimativa funciona

1. **Roofline de brinquedo por passo de decode:**
   `passo = max(leitura dos pesos + leitura do KV, computo) + overhead`.
   Pesos = parâmetros × bits/8; leitura = pesos ÷ largura de banda.
2. **Batch** divide a leitura dos pesos entre as sequências: a
   latência por token pode subir um pouco (KV maior), mas a
   energia/token e o throughput total melhoram muito. A demo inclui a
   tabela de sensibilidade de batch 1 a 32.
3. **Cache KV** evita reprocessar o contexto: sem ele, cada passo
   computa `2·N·contexto` FLOPs em vez de `2·N`. O KV custa memória
   (0,393 GB no cenário base) — a conta mostra os dois lados.
4. **Especulação simulada:** um rascunho pequeno propõe `k` tokens e o
   modelo grande verifica numa passada. Tokens aceitos esperados por
   rodada: `E = (1 − a^(k+1)) / (1 − a)` para taxa de aceitação `a`
   (com `a = 0,70` e `k = 4`, E ≈ 2,773). Com aceitação zero, a
   especulação **piora** a latência — o estimador não inventa ganho.
5. **Energia** = potência assumida × tempo (prefill + decode),
   dividida pelos tokens gerados (`batch × saída`). **Orçamento:**
   cada limite ganha OK/ESTOURA com margem; a recomendação é a
   variante de menor energia/token dentro do orçamento.

Todos os coeficientes são ajustáveis no cenário (banda, TFLOPS,
potência, KV por token) — ajuste para a sua realidade e continue
tratando o resultado como estimativa.

## Como rodar

Pré-requisito: Node 22.18+ (type stripping nativo; zero dependências,
sem build).

```sh
./bin/ara953 demo                            # cenário fictício da demo
./bin/ara953 estimar exemplo/cenario.json    # o seu cenário (JSON)
./bin/ara953 grafico assets/grafico.svg      # mapa SVG latência × energia
./bin/ara953 serve                           # relógio web em http://127.0.0.1:9530
./bin/ara953 --help                          # ajuda completa
```

Formato do cenário (veja `exemplo/cenario.json`):

```json
{"nome":"base 7B 8 bits","modeloBilhoes":7,"bitsPorPeso":8,
 "tokensEntrada":512,"tokensSaida":256,"batch":1,"cacheKv":true,
 "especulacao":{"ativa":false,"rascunhoBilhoes":0.7,
   "taxaAceitacao":0.7,"tokensPorRodada":4},
 "hardware":{"larguraBandaGBs":200,"tflops":40,"potenciaW":45},
 "orcamento":{"latenciaMaxMsPorToken":50,"energiaMaxJPorToken":2,
   "energiaTotalMaxJ":600,"tempoTotalMaxS":12}}
```

Também dá para usar o `Makefile`: `make demo`, `make serve`,
`make test`, `make check`.

## O relógio web

`./bin/ara953 serve` abre o **relógio de bolso** em
**http://127.0.0.1:9530** — só nesta máquina, nunca na rede. Caixa de
latão com corrente e coroa, mostrador de marfim com numerais romanos,
**engrenagens à mostra girando no ritmo dos tokens/s**, ponteiro
vermelho para a latência, verde para a energia e um **submostrador de
bateria** com a folga do orçamento de energia. À direita, a tampa
aberta vira a **caderneta do relojoeiro**: ajuste modelo, precisão,
tokens, batch, cache KV, especulação e orçamento, e aperte **DAR
CORDA** para reestimar — ponteiros, engrenagens, bateria e a tabela de
variantes (com selos de Pareto e de orçamento) se movem juntos. Tudo
desenhado à mão em CSS/SVG, fontes do sistema, zero CDN — funciona
offline.

### API JSON

| Rota | Método | O que faz |
|---|---|---|
| `/` | GET | o relógio de bolso (HTML) |
| `/api/health` | GET | `{"ok":true,"agente":"ara953","porta":9530}` |
| `/api/demo` | GET | a estimativa completa da demo |
| `/api/estimar` | POST | `{"cenario":{...}}` → base, variantes, orçamento, recomendação, sensibilidade ao batch |

Respostas: `200` sucesso, `400` cenário inválido, `404` rota
desconhecida, `405` método errado. Corpo limitado a 256 KB,
`Cache-Control: no-store`.

```sh
curl -s -X POST http://127.0.0.1:9530/api/estimar \
  -H 'Content-Type: application/json' \
  -d '{"cenario":{"modeloBilhoes":7,"bitsPorPeso":4,"tokensEntrada":512,"tokensSaida":256,"batch":4,"cacheKv":true}}'
```

## Testes

```sh
make test    # node --test tests/*.test.ts
make check   # testes + grafico byte a byte + demo + estimar no exemplo
```

Os testes cobrem os valores fixos da demo (37,04 ms/token,
1,7044 J/token, recomendação e orçamento), o efeito do batch
(energia/token cai, throughput sobe, latência não despenca),
quantização, cache KV desligado, especulação (fórmula de aceitos,
ganho com aceitação 0,70 e prejuízo com aceitação zero), orçamento
estourado, sensibilidade ao batch monotônica, cenário inválido,
gráfico determinístico e o servidor (health exato, página, demo,
estimar e erros).

## Privacidade

Local e privado por construção: o servidor escuta só em `127.0.0.1`,
não há chamadas de rede, CDN, fonte externa, conta ou telemetria. Seus
cenários não saem da máquina — e, de novo, são estimativas de um
modelo de brinquedo, não medições.

## Licença

MIT — veja [LICENSE](LICENSE). Copyright (c) 2026 allyxzs.
