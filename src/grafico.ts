import { resultadoDemo } from "./demo.ts";

function escapar(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Gráfico SVG determinístico gerado pelo próprio código: mapa de
// trade-off das variantes da demo (latência × energia por token, eixos
// em escala log), com as linhas do orçamento e a frente de Pareto.
// Moldura de latão do relógio de bolso.
export function graficoSvg(): string {
  const r = resultadoDemo();
  const largura = 820;
  const altura = 520;
  const x0 = 110;
  const x1 = 760;
  const y0 = 96;
  const y1 = 440;
  const lats = r.variantes.map((v) => v.latenciaMsPorToken);
  const eners = r.variantes.map((v) => v.energiaJPorToken);
  const latMin = Math.min(...lats) / 1.6;
  const latMax = Math.max(...lats) * 1.5;
  const enerMin = Math.min(...eners) / 1.8;
  const enerMax = Math.max(...eners) * 1.6;
  const px = (lat: number): number =>
    x0 + ((Math.log10(lat) - Math.log10(latMin)) / (Math.log10(latMax) - Math.log10(latMin))) * (x1 - x0);
  const py = (ener: number): number =>
    y1 - ((Math.log10(ener) - Math.log10(enerMin)) / (Math.log10(enerMax) - Math.log10(enerMin))) * (y1 - y0);

  const linhas: string[] = [];
  linhas.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}">`,
    `<rect width="100%" height="100%" fill="#2e2118"/>`,
    `<rect x="14" y="14" width="${largura - 28}" height="${altura - 28}" rx="18" fill="#f6ecd4" stroke="#b08a3e" stroke-width="6"/>`,
    `<circle cx="52" cy="52" r="16" fill="none" stroke="#b08a3e" stroke-width="5"/>`,
    `<rect x="44" y="66" width="16" height="12" fill="#b08a3e"/>`,
    `<text x="84" y="48" font-family="Georgia,serif" font-size="22" fill="#4a3419">ARA 953 · Trade-off latência × energia (estimativa rotulada)</text>`,
    `<text x="84" y="70" font-family="monospace" font-size="12" fill="#7a5c2e">variantes da demo · eixos em escala log · modelo de brinquedo, não é benchmark</text>`,
  );
  // Grade logarítmica
  for (const lat of [5, 10, 20, 50, 100, 200, 500]) {
    if (lat < latMin || lat > latMax) continue;
    const x = px(lat).toFixed(1);
    linhas.push(
      `<line x1="${x}" y1="${y0}" x2="${x}" y2="${y1}" stroke="#d9c69a" stroke-width="1"/>`,
      `<text x="${x}" y="${y1 + 20}" font-family="monospace" font-size="11" fill="#7a5c2e" text-anchor="middle">${lat}</text>`,
    );
  }
  for (const ener of [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10]) {
    if (ener < enerMin || ener > enerMax) continue;
    const y = py(ener).toFixed(1);
    linhas.push(
      `<line x1="${x0}" y1="${y}" x2="${x1}" y2="${y}" stroke="#d9c69a" stroke-width="1"/>`,
      `<text x="${x0 - 8}" y="${(py(ener) + 4).toFixed(1)}" font-family="monospace" font-size="11" fill="#7a5c2e" text-anchor="end">${ener}</text>`,
    );
  }
  linhas.push(
    `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="none" stroke="#b08a3e" stroke-width="2"/>`,
    `<text x="${(x0 + x1) / 2}" y="${y1 + 42}" font-family="Georgia,serif" font-size="13" fill="#4a3419" text-anchor="middle">latência (ms/token) → menor é mais rápido</text>`,
    `<text x="34" y="${(y0 + y1) / 2}" font-family="Georgia,serif" font-size="13" fill="#4a3419" text-anchor="middle" transform="rotate(-90 34 ${(y0 + y1) / 2})">energia (J/token) → menor gasta menos</text>`,
  );
  // Linhas do orçamento da demo
  const latLim = r.cenario.orcamento.latenciaMaxMsPorToken;
  const enerLim = r.cenario.orcamento.energiaMaxJPorToken;
  if (latLim !== undefined && latLim > latMin && latLim < latMax) {
    const x = px(latLim).toFixed(1);
    linhas.push(
      `<line x1="${x}" y1="${y0}" x2="${x}" y2="${y1}" stroke="#a33b2e" stroke-width="2" stroke-dasharray="7 5"/>`,
      `<text x="${(px(latLim) + 6).toFixed(1)}" y="${y0 + 16}" font-family="monospace" font-size="11" fill="#a33b2e">orçamento ${latLim} ms/token</text>`,
    );
  }
  if (enerLim !== undefined && enerLim > enerMin && enerLim < enerMax) {
    const y = py(enerLim).toFixed(1);
    linhas.push(
      `<line x1="${x0}" y1="${y}" x2="${x1}" y2="${y}" stroke="#a33b2e" stroke-width="2" stroke-dasharray="7 5"/>`,
      `<text x="${x1 - 6}" y="${(py(enerLim) - 8).toFixed(1)}" font-family="monospace" font-size="11" fill="#a33b2e" text-anchor="end">orçamento ${enerLim} J/token</text>`,
    );
  }
  // Frente de Pareto ligando os pontos não dominados
  const pareto = r.variantes
    .filter((v) => v.pareto)
    .sort((a, b) => a.latenciaMsPorToken - b.latenciaMsPorToken);
  if (pareto.length > 1) {
    const pontos = pareto
      .map((v) => `${px(v.latenciaMsPorToken).toFixed(1)},${py(v.energiaJPorToken).toFixed(1)}`)
      .join(" ");
    linhas.push(
      `<polyline points="${pontos}" fill="none" stroke="#3e6b4f" stroke-width="2.5" stroke-dasharray="2 5" stroke-linecap="round"/>`,
    );
  }
  // Pontos das variantes (engrenagens do relógio)
  for (const v of r.variantes) {
    const cx = px(v.latenciaMsPorToken);
    const cy = py(v.energiaJPorToken);
    const cor = v.nome === r.recomendacao.nome ? "#3e6b4f" : v.pareto ? "#b08a3e" : "#8a7a5c";
    const raio = v.nome === r.recomendacao.nome ? 11 : 8;
    linhas.push(
      `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${raio}" fill="${cor}" stroke="#4a3419" stroke-width="2"/>`,
      `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3" fill="#f6ecd4"/>`,
      `<text x="${(cx + raio + 6).toFixed(1)}" y="${(cy - 2).toFixed(1)}" font-family="Georgia,serif" font-size="13" fill="#4a3419">${escapar(v.nome)}</text>`,
      `<text x="${(cx + raio + 6).toFixed(1)}" y="${(cy + 14).toFixed(1)}" font-family="monospace" font-size="11" fill="#7a5c2e">${v.latenciaMsPorToken.toFixed(2)} ms · ${v.energiaJPorToken.toFixed(4)} J</text>`,
    );
  }
  linhas.push(
    `<text x="40" y="${altura - 28}" font-family="monospace" font-size="11.5" fill="#7a5c2e">verde tracejado = frente de Pareto · ponto verde = recomendada (${escapar(r.recomendacao.nome)}) · meça no hardware real antes de decidir</text>`,
    `</svg>`,
  );
  return linhas.join("\n") + "\n";
}
