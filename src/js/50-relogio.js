/* Cronômetro. Guarda o instante de início, então continua certo após recarregar. */
const TOTAL = DATA.blocos.reduce((s, b) => s + b.minutos * 60, 0);
const decorrido = () => Math.floor((estado.relogio.acumulado + (estado.relogio.desde ? Date.now() - estado.relogio.desde : 0)) / 1000);
const mmss = s => String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");

/* Bloco que o plano prevê para o tempo decorrido. */
function previsto(t) {
  let inicio = 0;
  for (let i = 0; i < DATA.blocos.length; i++) {
    const duracao = DATA.blocos[i].minutos * 60;
    if (t < inicio + duracao) return { i, inicio, duracao };
    inicio += duracao;
  }
  const i = DATA.blocos.length - 1;
  const duracao = DATA.blocos[i].minutos * 60;
  return { i, inicio: TOTAL - duracao, duracao };
}

App.atualizarRelogio = () => {
  const t = decorrido();
  const p = previsto(t);
  const fracao = Math.min(1, (t - p.inicio) / p.duracao);
  const titulo = DATA.blocos[p.i].titulo;
  $("#tempo").textContent = mmss(t);
  $("#tempo").classList.toggle("estourou", t > TOTAL);
  $("#previsto").textContent = t >= TOTAL
    ? (t > TOTAL ? `Tempo excedido em ${mmss(t - TOTAL)}` : "Tempo encerrado")
    : !t ? `Cronômetro parado. Primeiro bloco: ${titulo}`
    : `Previsto agora: ${titulo}, restam ${mmss(p.inicio + p.duracao - t)}`;
  $("#barra i").style.width = fracao * 100 + "%";
  $("#barra").setAttribute("aria-valuenow", Math.round(fracao * 100));
  $("#btn-ir").hidden = !t || p.i === App.atual;
  $("#btn-ir").dataset.ir = p.i;
  const acao = estado.relogio.desde ? "Pausar" : t ? "Continuar" : "Iniciar";
  const iniciar = $("#btn-iniciar");
  if (iniciar.getAttribute("aria-label") !== acao) {
    iniciar.setAttribute("aria-label", acao);
    iniciar.title = acao;
    iniciar.innerHTML = icone(acao === "Pausar" ? "pause" : "play");
  }

  let inicio = 0;
  $$("#menu button").forEach((botao, i) => {
    const duracao = DATA.blocos[i].minutos * 60;
    const feito = Math.max(0, Math.min(1, (t - inicio) / duracao)) * 100 + "%";
    $(".trilho i", botao).style.height = feito;
    botao.style.setProperty("--feito", feito);
    botao.classList.toggle("previsto-agora", t > 0 && i === p.i);
    inicio += duracao;
  });
};

App.alternarRelogio = () => {
  const r = estado.relogio;
  if (r.desde) { r.acumulado += Date.now() - r.desde; r.desde = null; }
  else r.desde = Date.now();
  salvar();
  App.atualizarRelogio();
};
App.zerarRelogio = () => {
  if (decorrido() && !confirm("Zerar o cronômetro?")) return;
  estado.relogio = { acumulado: 0, desde: null };
  salvar();
  App.atualizarRelogio();
};
