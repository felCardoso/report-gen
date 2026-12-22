/* Cronômetro por bloco: o tempo conta no bloco que está na tela.
   Guarda o instante de início, então continua certo após recarregar. */
const TOTAL = DATA.blocos.reduce((s, b) => s + b.minutos * 60, 0);
const mmss = s => String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
if (!estado.relogio.blocos) estado.relogio = { blocos: {}, ativo: null, desde: null };

const gasto = id => {
  const r = estado.relogio;
  return (r.blocos[id] || 0) + (r.desde && r.ativo === id ? Date.now() - r.desde : 0);
};
const decorrido = () => Math.floor(DATA.blocos.reduce((s, b) => s + gasto(b.id), 0) / 1000);

/* Fecha a contagem do bloco ativo e passa a contar no bloco informado. */
App.contarEm = id => {
  const r = estado.relogio;
  if (r.ativo === id) return;
  if (r.desde) {
    r.blocos[r.ativo] = gasto(r.ativo);
    r.desde = Date.now();
  }
  r.ativo = id;
  salvar();
};

App.atualizarRelogio = () => {
  const t = decorrido();
  const bloco = DATA.blocos[App.atual];
  const usado = Math.floor(gasto(bloco.id) / 1000);
  const plano = bloco.minutos * 60;
  const fracao = Math.min(1, usado / plano);
  $("#tempo").textContent = mmss(t);
  $("#tempo").classList.toggle("estourou", t > TOTAL);
  $("#previsto").textContent = `${bloco.titulo}: ${mmss(usado)} de ${mmss(plano)}`
    + (usado > plano ? `, passou ${mmss(usado - plano)}` : "");
  $("#previsto").classList.toggle("estourou", usado > plano);
  $("#barra i").style.width = fracao * 100 + "%";
  $("#barra").classList.toggle("estourou", usado > plano);
  $("#barra").setAttribute("aria-valuenow", Math.round(fracao * 100));

  const acao = estado.relogio.desde ? "Pausar" : t ? "Continuar" : "Iniciar";
  const iniciar = $("#btn-iniciar");
  if (iniciar.getAttribute("aria-label") !== acao) {
    iniciar.setAttribute("aria-label", acao);
    iniciar.title = acao;
    iniciar.innerHTML = icone(acao === "Pausar" ? "pause" : "play");
  }

  $$("#menu button").forEach((botao, i) => {
    const b = DATA.blocos[i];
    const s = Math.floor(gasto(b.id) / 1000);
    const feito = Math.min(1, s / (b.minutos * 60)) * 100 + "%";
    $(".trilho i", botao).style.height = feito;
    botao.style.setProperty("--feito", feito);
    $(".min", botao).textContent = s ? `${mmss(s)} / ${b.minutos}` : `${b.minutos} min`;
    botao.classList.toggle("estourou", s > b.minutos * 60);
  });
};

App.alternarRelogio = () => {
  const r = estado.relogio;
  if (r.desde) { r.blocos[r.ativo] = gasto(r.ativo); r.desde = null; }
  else r.desde = Date.now();
  salvar();
  App.atualizarRelogio();
};
App.zerarRelogio = () => {
  if (decorrido() && !confirm("Zerar o cronômetro de todos os blocos?")) return;
  estado.relogio = { blocos: {}, ativo: DATA.blocos[App.atual].id, desde: null };
  salvar();
  App.atualizarRelogio();
};
