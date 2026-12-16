// Relógio de bolso do relojoeiro: caixa de latão com coroa e corrente,
// mostrador de marfim com numerais romanos, engrenagens à mostra
// girando, ponteiros de latência/energia e submostrador de bateria
// (folga do orçamento). À direita, a tampa aberta vira a caderneta de
// ajustes. Tudo inline, sem CDN nem fonte externa.
export const PAGINA_HTML = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 953 — Relógio de Bolso da Inferência</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;font-family:Georgia,'Times New Roman',serif;color:#4a3419;
    background:#3a2a1a;background-image:repeating-linear-gradient(90deg,#3a2a1a 0 118px,#332416 118px 122px),repeating-linear-gradient(0deg,rgba(0,0,0,.14) 0 2px,transparent 2px 9px)}
  .mesa{max-width:1120px;margin:0 auto;padding:26px 22px 40px}
  .cabeca{text-align:center;color:#f6ecd4;margin-bottom:4px}
  .cabeca h1{margin:0;font-size:30px;letter-spacing:3px;text-transform:uppercase;text-shadow:0 2px 0 rgba(0,0,0,.5)}
  .cabeca p{margin:6px 0 0;font-style:italic;color:#e3cf9f}
  .aviso{max-width:920px;margin:16px auto 22px;background:#f6ecd4;border:2px dashed #a33b2e;border-radius:6px;
    padding:10px 16px;font-size:14px;text-align:center;transform:rotate(-.3deg);box-shadow:0 8px 18px rgba(0,0,0,.4)}
  .aviso strong{color:#a33b2e}
  .conjunto{display:flex;gap:30px;align-items:flex-start;justify-content:center;flex-wrap:wrap}
  /* ---- o relógio ---- */
  .relogio-col{text-align:center}
  .corrente{width:210px;height:64px;margin:0 auto -8px;border:5px dotted #c9a24d;border-bottom:none;
    border-radius:120px 120px 0 0;opacity:.9}
  .argola{width:54px;height:54px;margin:0 auto -16px;border:8px solid #b08a3e;border-radius:50%;
    background:transparent;box-shadow:inset 0 2px 4px rgba(0,0,0,.4);position:relative;z-index:2}
  .coroa{width:76px;height:30px;margin:0 auto -6px;background:repeating-linear-gradient(90deg,#b08a3e 0 6px,#8a6a2a 6px 12px);
    border:3px solid #6e521f;border-radius:8px 8px 3px 3px;position:relative;z-index:2}
  .caixa{width:470px;height:470px;max-width:92vw;aspect-ratio:1;margin:0 auto;border-radius:50%;position:relative;
    background:radial-gradient(circle at 34% 30%,#e8c877,#b08a3e 55%,#7d5c22 88%);
    box-shadow:0 26px 46px rgba(0,0,0,.55),inset 0 3px 8px rgba(255,244,200,.8),inset 0 -10px 20px rgba(60,40,8,.55);
    padding:26px}
  .mostrador{width:100%;height:100%;border-radius:50%;position:relative;overflow:hidden;
    background:radial-gradient(circle at 50% 42%,#fdf6e0,#f6ecd4 62%,#e9d9ae);
    box-shadow:inset 0 0 0 3px #8a6a2a,inset 0 10px 26px rgba(122,92,46,.35)}
  .mostrador svg{position:absolute;inset:0;width:100%;height:100%}
  .engrenagem{transform-box:fill-box;transform-origin:center;animation:girar 4s linear infinite}
  .engrenagem.inversa{animation-direction:reverse}
  @keyframes girar{to{transform:rotate(360deg)}}
  .ponteiro{transform-box:fill-box;transform-origin:50% 92%;transition:transform 1.1s cubic-bezier(.34,1.3,.5,1)}
  .marca{position:absolute;font-size:19px;font-weight:bold;color:#4a3419;transform:translate(-50%,-50%)}
  .gravura{position:absolute;left:0;right:0;top:17%;text-align:center;font-size:13px;letter-spacing:4px;color:#7a5c2e}
  .submostrador{position:absolute;left:50%;bottom:9%;transform:translateX(-50%);width:172px;text-align:center;
    background:rgba(253,246,224,.88);border:2px solid #b08a3e;border-radius:12px;padding:7px 10px 9px}
  .submostrador .rotulo{font-size:10.5px;letter-spacing:2px;color:#7a5c2e;text-transform:uppercase}
  .bateria{height:17px;border:2.5px solid #4a3419;border-radius:4px;margin:5px 12px 3px 2px;position:relative;background:#e9d9ae}
  .bateria::after{content:"";position:absolute;right:-10px;top:3px;width:6px;height:7px;background:#4a3419;border-radius:0 2px 2px 0}
  .bateria i{display:block;height:100%;width:27%;background:repeating-linear-gradient(90deg,#3e6b4f 0 12px,#35604a 12px 14px);
    transition:width 1s ease}
  .bateria.baixa i{background:repeating-linear-gradient(90deg,#a33b2e 0 12px,#8c2f24 12px 14px)}
  .leitura{font-family:ui-monospace,Menlo,monospace;font-size:13px;color:#4a3419}
  .legenda-relogio{color:#e3cf9f;font-style:italic;margin-top:16px;font-size:14px;max-width:470px}
  /* ---- a tampa aberta / caderneta ---- */
  .tampa{flex:1;min-width:340px;max-width:560px;background:#f6ecd4;border:6px solid #b08a3e;border-radius:14px;
    box-shadow:0 22px 40px rgba(0,0,0,.5),inset 0 0 40px rgba(176,138,62,.25);padding:20px 24px 24px;transform:rotate(.4deg)}
  .tampa h2{margin:0 0 2px;font-size:20px;letter-spacing:2px;text-transform:uppercase;text-align:center}
  .tampa .sub{text-align:center;font-style:italic;color:#7a5c2e;margin:0 0 14px;font-size:14px}
  .grade{display:grid;grid-template-columns:1fr 1fr;gap:10px 16px}
  label{font-size:12.5px;letter-spacing:1px;text-transform:uppercase;color:#7a5c2e;display:block}
  input[type=number],select{width:100%;margin-top:3px;font-family:Georgia,serif;font-size:16px;padding:6px 8px;
    border:none;border-bottom:2px solid #b08a3e;background:rgba(255,252,240,.7);color:#4a3419}
  input[type=range]{width:100%;margin-top:10px;accent-color:#a33b2e}
  .interruptor{display:flex;align-items:center;gap:9px;font-size:15px;text-transform:none;letter-spacing:0;color:#4a3419;margin-top:8px}
  .interruptor input{width:19px;height:19px;accent-color:#3e6b4f}
  .valor{font-family:ui-monospace,monospace;font-size:13px;color:#a33b2e}
  #corda{display:block;width:100%;margin:18px 0 6px;background:#a33b2e;color:#fdf6e0;border:3px solid #6e1f14;
    border-radius:10px;font-family:Georgia,serif;font-size:19px;letter-spacing:2px;padding:12px;cursor:pointer;
    box-shadow:0 5px 0 #6e1f14}
  #corda:active{transform:translateY(3px);box-shadow:0 2px 0 #6e1f14}
  .erro{color:#a33b2e;font-family:ui-monospace,monospace;font-size:13px;min-height:18px;text-align:center}
  .numeros{display:flex;gap:10px;flex-wrap:wrap;margin:10px 0}
  .numero{flex:1;min-width:118px;text-align:center;border:2px solid #b08a3e;border-radius:10px;padding:8px 4px;background:rgba(255,252,240,.65)}
  .numero b{display:block;font-size:21px}
  .numero span{font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#7a5c2e}
  table{width:100%;border-collapse:collapse;font-size:13.5px;margin-top:8px}
  th{font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#7a5c2e;border-bottom:2px solid #b08a3e;padding:5px 4px;text-align:left}
  td{border-bottom:1px solid #d9c69a;padding:6px 4px;vertical-align:top}
  td.num{font-family:ui-monospace,monospace;text-align:right;white-space:nowrap}
  .selo{display:inline-block;border:2px solid #3e6b4f;color:#3e6b4f;border-radius:4px;padding:0 5px;
    font-family:ui-monospace,monospace;font-size:10.5px;transform:rotate(-2deg)}
  .selo.fora{border-color:#a33b2e;color:#a33b2e}
  .recomendacao{margin-top:14px;border:2px dashed #3e6b4f;border-radius:10px;padding:10px 14px;background:rgba(62,107,79,.08)}
  .orcamento{font-family:ui-monospace,monospace;font-size:12.5px;margin-top:10px;line-height:1.7}
  footer{text-align:center;color:#cbb27a;font-style:italic;margin-top:30px;font-size:13.5px}
</style>
</head>
<body>
<div class="mesa">
  <div class="cabeca">
    <h1>ARA 953 · Inferência Eficiente</h1>
    <p>O relógio de bolso que estima latência e energia por token — antes de gastar a bateria.</p>
  </div>
  <div class="aviso"><strong>Estimativa rotulada de modelo de brinquedo</strong> (roofline simplificado,
  coeficientes fictícios/ajustáveis): <strong>não é benchmark de hardware real</strong>, não roda modelo
  nenhum e não mede sua máquina (127.0.0.1:9530). Compare trade-offs aqui; decida medindo no hardware de verdade.</div>

  <div class="conjunto">
    <div class="relogio-col">
      <div class="corrente"></div>
      <div class="argola"></div>
      <div class="coroa" title="coroa: dê corda no botão da caderneta"></div>
      <div class="caixa">
        <div class="mostrador">
          <svg viewBox="0 0 400 400" aria-label="Mostrador com engrenagens, ponteiros de latência e energia">
            <g fill="#c9a24d" stroke="#8a6a2a" stroke-width="1.5">
              <g class="engrenagem" id="eng1">
                <path d="M118 96 l7 14 15-4 -1 15 15 3 -8 13 12 9 -14 7 5 14 -16-1 -3 15 -12-9 -11 10 -5-15 -15 3 1-15 -15-4 8-13 -12-9 14-7 -5-14 16 1 3-15 12 9 11-10 5 15 15-3 -1 15z" transform="translate(-18,-8) scale(.92)"/>
                <circle cx="100" cy="112" r="17" fill="#f6ecd4"/>
              </g>
              <g class="engrenagem inversa" id="eng2">
                <path d="M300 250 l6 12 13-3 -1 13 13 3 -7 11 10 8 -12 6 4 12 -14-1 -2 13 -11-8 -9 9 -4-13 -13 3 1-13 -13-3 7-11 -10-8 12-6 -4-12 14 1 2-13 11 8 9-9 4 13 13-3 -1 13z" transform="translate(-24,-16) scale(.9)"/>
                <circle cx="276" cy="234" r="14" fill="#f6ecd4"/>
              </g>
              <g class="engrenagem" id="eng3">
                <path d="M318 92 l5 10 11-3 -1 11 11 2 -6 10 9 6 -10 5 3 11 -12-1 -2 11 -9-7 -8 8 -4-11 -11 2 1-11 -11-3 6-10 -9-6 10-5 -3-11 12 1 2-11 9 7 8-8 4 11 11-2 -1 11z" transform="translate(-20,-6) scale(.9)"/>
                <circle cx="298" cy="98" r="11" fill="#f6ecd4"/>
              </g>
            </g>
            <g stroke="#8a6a2a" stroke-width="2">
              <line x1="200" y1="18" x2="200" y2="34"/><line x1="382" y1="200" x2="366" y2="200"/>
              <line x1="200" y1="382" x2="200" y2="366"/><line x1="18" y1="200" x2="34" y2="200"/>
              <line x1="291" y1="43" x2="283" y2="57"/><line x1="357" y1="109" x2="343" y2="117"/>
              <line x1="357" y1="291" x2="343" y2="283"/><line x1="291" y1="357" x2="283" y2="343"/>
              <line x1="109" y1="357" x2="117" y2="343"/><line x1="43" y1="291" x2="57" y2="283"/>
              <line x1="43" y1="109" x2="57" y2="117"/><line x1="109" y1="43" x2="117" y2="57"/>
            </g>
            <g class="ponteiro" id="ponteiro-energia">
              <path d="M200 208 L193 200 L200 118 L207 200 Z" fill="#3e6b4f"/>
            </g>
            <g class="ponteiro" id="ponteiro-latencia">
              <path d="M200 214 L195 200 L200 62 L205 200 Z" fill="#a33b2e"/>
            </g>
            <circle cx="200" cy="200" r="11" fill="#b08a3e" stroke="#6e521f" stroke-width="3"/>
          </svg>
          <span class="marca" style="left:50%;top:9%">XII</span>
          <span class="marca" style="left:91%;top:50%">III</span>
          <span class="marca" style="left:50%;top:90%">VI</span>
          <span class="marca" style="left:9%;top:50%">IX</span>
          <div class="gravura">ARA · 953</div>
          <div class="submostrador">
            <div class="rotulo">bateria · folga do orçamento</div>
            <div class="bateria" id="bateria"><i id="bateria-carga"></i></div>
            <div class="leitura" id="leitura-bateria">—</div>
          </div>
        </div>
      </div>
      <p class="legenda-relogio">Ponteiro vermelho: latência por token · ponteiro verde: energia por token ·
      engrenagens giram no ritmo dos tokens/s · bateria: quanto do orçamento de energia ainda sobra.</p>
    </div>

    <div class="tampa">
      <h2>Caderneta do relojoeiro</h2>
      <p class="sub">ajuste as engrenagens do cenário e dê corda</p>
      <div class="grade">
        <label>Modelo (bilhões de parâmetros)
          <input type="number" id="modelo" value="7" min="0.1" step="0.1"></label>
        <label>Precisão dos pesos
          <select id="bits">
            <option value="4">4 bits (quantizado)</option>
            <option value="8" selected>8 bits</option>
            <option value="16">16 bits (fp16)</option>
          </select></label>
        <label>Tokens de entrada
          <input type="number" id="entrada" value="512" min="1" step="1"></label>
        <label>Tokens de saída
          <input type="number" id="saida" value="256" min="1" step="1"></label>
        <label>Batch <span class="valor" id="batch-valor">1</span>
          <input type="range" id="batch" min="1" max="32" step="1" value="1"></label>
        <label>Taxa de aceitação (especulação) <span class="valor" id="taxa-valor">0,70</span>
          <input type="range" id="taxa" min="0" max="0.95" step="0.05" value="0.7"></label>
        <label class="interruptor"><input type="checkbox" id="cache" checked> cache KV ligado</label>
        <label class="interruptor"><input type="checkbox" id="espec"> especulação simulada</label>
        <label>Orçamento: latência máx. (ms/token)
          <input type="number" id="orc-lat" value="50" min="1" step="1"></label>
        <label>Orçamento: energia máx. (J/token)
          <input type="number" id="orc-ener" value="2" min="0.01" step="0.1"></label>
        <label>Orçamento: energia total máx. (J)
          <input type="number" id="orc-total" value="600" min="1" step="10"></label>
        <label>Potência assumida (W)
          <input type="number" id="potencia" value="45" min="1" step="1"></label>
      </div>
      <button id="corda">⟳ DAR CORDA — ESTIMAR</button>
      <div class="erro" id="erro"></div>
      <div class="numeros">
        <div class="numero"><b id="n-lat">—</b><span>ms / token</span></div>
        <div class="numero"><b id="n-ener">—</b><span>J / token</span></div>
        <div class="numero"><b id="n-tps">—</b><span>tokens/s (total)</span></div>
        <div class="numero"><b id="n-total">—</b><span>J no total</span></div>
      </div>
      <table>
        <thead><tr><th>Variante</th><th style="text-align:right">ms/token</th><th style="text-align:right">J/token</th><th>Selos</th></tr></thead>
        <tbody id="variantes"></tbody>
      </table>
      <div class="orcamento" id="orcamento"></div>
      <div class="recomendacao" id="recomendacao"></div>
    </div>
  </div>
  <footer>Latão, marfim e aritmética: batch divide a leitura dos pesos, cache KV evita reprocessar o contexto,
  especulação troca passos grandes por rascunhos verificados — tudo estimado, nada medido.</footer>
</div>
<script>
function escapar(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');}
function anguloLog(valor,min,max){var t=(Math.log10(Math.max(min,Math.min(max,valor)))-Math.log10(min))/(Math.log10(max)-Math.log10(min));return -125+t*250;}
function cenario(){
  var modelo=Number(document.getElementById('modelo').value);
  return {nome:'cenário da caderneta',modeloBilhoes:modelo,
    bitsPorPeso:Number(document.getElementById('bits').value),
    tokensEntrada:Number(document.getElementById('entrada').value),
    tokensSaida:Number(document.getElementById('saida').value),
    batch:Number(document.getElementById('batch').value),
    cacheKv:document.getElementById('cache').checked,
    especulacao:{ativa:document.getElementById('espec').checked,
      rascunhoBilhoes:Math.max(0.1,Math.round(modelo/10*100)/100),
      taxaAceitacao:Number(document.getElementById('taxa').value),tokensPorRodada:4},
    hardware:{larguraBandaGBs:200,tflops:40,potenciaW:Number(document.getElementById('potencia').value)},
    orcamento:{latenciaMaxMsPorToken:Number(document.getElementById('orc-lat').value),
      energiaMaxJPorToken:Number(document.getElementById('orc-ener').value),
      energiaTotalMaxJ:Number(document.getElementById('orc-total').value)}};
}
function desenhar(r){
  var b=r.base;
  document.getElementById('n-lat').textContent=b.latenciaMsPorToken.toFixed(2);
  document.getElementById('n-ener').textContent=b.energiaJPorToken.toFixed(4);
  document.getElementById('n-tps').textContent=b.throughputTotalTokensPorSegundo.toFixed(1);
  document.getElementById('n-total').textContent=b.energiaTotalJ.toFixed(0);
  document.getElementById('ponteiro-latencia').style.transform='rotate('+anguloLog(b.latenciaMsPorToken,5,500)+'deg)';
  document.getElementById('ponteiro-energia').style.transform='rotate('+anguloLog(b.energiaJPorToken,0.05,10)+'deg)';
  var dur=Math.max(0.6,Math.min(7,30/Math.max(1,b.throughputTotalTokensPorSegundo)));
  ['eng1','eng2','eng3'].forEach(function(id){document.getElementById(id).style.animationDuration=dur+'s';});
  var limite=r.cenario.orcamento.energiaTotalMaxJ;
  var folga=limite?Math.max(0,Math.min(1,1-b.energiaTotalJ/limite)):0;
  var carga=document.getElementById('bateria-carga');
  carga.style.width=(folga*100).toFixed(1)+'%';
  document.getElementById('bateria').className='bateria'+(folga<0.2?' baixa':'');
  document.getElementById('leitura-bateria').textContent=
    b.energiaTotalJ.toFixed(0)+' J de '+limite+' J · sobram '+(folga*100).toFixed(0)+'%';
  document.getElementById('variantes').innerHTML=r.variantes.map(function(v){
    var selos='';
    if(v.pareto)selos+='<span class="selo">Pareto</span> ';
    if(v.dentroOrcamento===true)selos+='<span class="selo">no orçamento</span>';
    if(v.dentroOrcamento===false)selos+='<span class="selo fora">fora</span>';
    return '<tr><td>'+escapar(v.nome)+'</td><td class="num">'+v.latenciaMsPorToken.toFixed(2)+
      '</td><td class="num">'+v.energiaJPorToken.toFixed(4)+'</td><td>'+selos+'</td></tr>';
  }).join('');
  document.getElementById('orcamento').innerHTML=r.orcamento.map(function(ch){
    return (ch.ok?'✓ ':'✗ ')+escapar(ch.item)+': '+ch.valor+' '+ch.unidade+' de '+ch.limite+
      ' '+ch.unidade+' (margem '+(ch.margemPct>0?'+':'')+ch.margemPct.toFixed(1)+'%)';
  }).join('<br>');
  document.getElementById('recomendacao').innerHTML='<strong>Variante recomendada: '+
    escapar(r.recomendacao.nome)+'</strong><br>'+escapar(r.recomendacao.motivo);
}
async function estimar(){
  var erro=document.getElementById('erro');erro.textContent='';
  var r=await fetch('/api/estimar',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({cenario:cenario()})});
  var dados=await r.json();
  if(!r.ok){erro.textContent='A corda travou: '+(dados.erro||r.status);return;}
  desenhar(dados);
}
document.getElementById('corda').onclick=estimar;
document.getElementById('batch').oninput=function(e){document.getElementById('batch-valor').textContent=e.target.value;};
document.getElementById('taxa').oninput=function(e){document.getElementById('taxa-valor').textContent=Number(e.target.value).toFixed(2).replace('.',',');};
estimar();
</script>
</body>
</html>
`;
