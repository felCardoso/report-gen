/* Monta a página, navegação, atalhos e eventos. Fica por último. */
App.irPara = (i, rolar = true) => {
  App.atual = Math.max(0, Math.min(DATA.blocos.length - 1, i));
  $$(".secao").forEach((s, n) => s.classList.toggle("ativa", n === App.atual));
  $$("#menu button").forEach((b, n) => n === App.atual ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current"));
  const ativo = $$("#menu button")[App.atual];
  const menu = $("#menu");
  menu.scrollLeft = ativo.offsetLeft - menu.clientWidth / 2 + ativo.clientWidth / 2;
  $("#posicao").textContent = `${App.atual + 1} de ${DATA.blocos.length}`;
  $("#btn-anterior").disabled = App.atual === 0;
  $("#btn-proximo").disabled = App.atual === DATA.blocos.length - 1;
  App.contarEm(DATA.blocos[App.atual].id);
  history.replaceState(null, "", "#" + DATA.blocos[App.atual].id);
  App.desenharCEO();
  App.desenharEmail();
  App.atualizarRelogio();
  if (rolar) window.scrollTo(0, 0);
};

function tema(valor) {
  document.documentElement.dataset.tema = valor;
  $("#btn-tema").innerHTML = valor === "escuro" ? icone("sun") + "Tema claro" : icone("moon") + "Tema escuro";
}
function apresentar(ligado) {
  estado.apresentacao = ligado;
  document.body.classList.toggle("apresentacao", ligado);
  $("#btn-apresentar").setAttribute("aria-pressed", ligado);
  salvar();
  recado(ligado ? "Modo apresentação: notas privadas escondidas" : "Notas privadas visíveis");
}

function montar() {
  document.title = `${DATA.reuniao.titulo} (${dataBR()})`;
  $("#marca").textContent = DATA.reuniao.titulo;
  $("#total").textContent = `de ${mmss(TOTAL)}`;
  $("#menu").innerHTML = DATA.blocos.map((b, i) => `<button type="button" data-ir="${i}" style="--min:${b.minutos}">
    <span class="trilho"><i></i></span><span class="nome">${esc(b.titulo)}</span><span class="min">${b.minutos} min</span></button>`).join("");
  $("#conteudo").innerHTML = DATA.blocos.map(b => `<section class="secao" id="s-${esc(b.id)}">
    ${b.tipo === "abertura" ? `<h1>${esc(DATA.reuniao.titulo)}</h1>` : `<h2>${esc(b.titulo)}</h2>`}
    ${b.texto ? `<p class="intro">${rico(b.texto)}</p>` : ""}
    ${App.blocos[b.tipo](b)}
    <details class="privado"><summary>${icone("lock")}Nota privada</summary>
      <textarea data-privada="${esc(b.id)}" aria-label="Notas privadas de ${esc(b.titulo)}">${esc(estado.privadas[b.id] || "")}</textarea></details>
  </section>`).join("");

  const fontes = [...new Set(DATA.indicadores.map(i => i.fonte).filter(Boolean))];
  $("#fontes").textContent = `Fontes: ${fontes.join("; ") || "não informadas"}. Gerado em ${DATA.gerado_em}.`;
  $("#aviso").hidden = !DATA.reuniao.exemplo;
  $("#aviso").textContent = "Dados de exemplo. Os números e os nomes são fictícios.";
}

document.addEventListener("click", e => {
  const alvo = e.target.closest("button");
  if (!alvo) return;
  const d = alvo.dataset;
  if (d.ir !== undefined) App.irPara(Number(d.ir));
  else if (d.indicador) App.abrirDetalhe(d.indicador);
  else if (d.vista) {
    estado.vista = d.vista;
    salvar();
    const cartoes = d.vista === "cartoes";
    $$("[data-vista]").forEach(b => b.setAttribute("aria-pressed", b.dataset.vista === d.vista));
    $$(".vista-cartoes").forEach(el => (el.hidden = !cartoes));
    $$(".vista-tabela").forEach(el => (el.hidden = cartoes));
  } else if (d.decisao) {
    const novo = estado.decisoes[d.decisao] === d.escolha ? null : d.escolha;
    estado.decisoes[d.decisao] = novo;
    $$("button", alvo.parentElement).forEach(b => b.setAttribute("aria-pressed", b.dataset.escolha === novo));
    salvar();
    App.desenharCEO();
    App.desenharEmail();
  } else if (d.removerCeo !== undefined) {
    estado.ceo.splice(Number(d.removerCeo), 1);
    salvar();
    App.desenharCEO();
    App.desenharEmail();
  } else if (d.acao) App.acoes[d.acao]();
});

document.addEventListener("input", e => {
  const { campo: chave, privada } = e.target.dataset;
  if (chave) {
    estado.campos[chave] = e.target.value;
    e.target.nextElementSibling.textContent = e.target.value;
    App.desenharCEO();
    App.desenharEmail();
  } else if (privada) estado.privadas[privada] = e.target.value;
  else return;
  salvar();
});

document.addEventListener("submit", e => {
  if (e.target.id !== "form-ceo") return;
  e.preventDefault();
  const texto = $("#novo-ceo").value.trim();
  if (!texto) return;
  estado.ceo.push(texto);
  $("#novo-ceo").value = "";
  salvar();
  App.desenharCEO();
  App.desenharEmail();
});

/* Atalhos. Dentro de um campo de texto, só o Esc funciona (sai do campo). */
document.addEventListener("keydown", e => {
  if ($("#detalhe").open) return; // o próprio <dialog> fecha com Esc
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.matches("textarea, input")) {
    if (e.key === "Escape") e.target.blur();
    return;
  }
  if (e.key === "ArrowRight" || e.key === "ArrowDown" && e.shiftKey) App.irPara(App.atual + 1);
  else if (e.key === "ArrowLeft" || e.key === "ArrowUp" && e.shiftKey) App.irPara(App.atual - 1);
  else if (e.key.toLowerCase() === "p") apresentar(!estado.apresentacao);
  else if (e.key === "Escape") $$("details[open]").forEach(d => (d.open = false));
  else return;
  e.preventDefault();
});

montar();
$$("[data-icone]").forEach(el => (el.outerHTML = icone(el.dataset.icone)));
tema(estado.tema || (matchMedia("(prefers-color-scheme: dark)").matches ? "escuro" : "claro"));
document.body.classList.toggle("apresentacao", estado.apresentacao);
$("#btn-apresentar").setAttribute("aria-pressed", estado.apresentacao);
$("#btn-iniciar").onclick = App.alternarRelogio;
$("#btn-zerar").onclick = App.zerarRelogio;
$("#mais").addEventListener("click", e => { if (e.target.closest("button")) $("#mais").hidePopover(); });
/* Na impressão, o contexto e as opções recolhidos aparecem. */
let abertosNaImpressao = [];
addEventListener("beforeprint", () => {
  abertosNaImpressao = $$("details.contexto:not([open])");
  abertosNaImpressao.forEach(d => (d.open = true));
});
addEventListener("afterprint", () => abertosNaImpressao.forEach(d => (d.open = false)));
$("#btn-anterior").onclick = () => App.irPara(App.atual - 1);
$("#btn-proximo").onclick = () => App.irPara(App.atual + 1);
$("#btn-apresentar").onclick = () => apresentar(!estado.apresentacao);
$("#btn-imprimir").onclick = () => window.print();
$("#btn-tema").onclick = () => {
  estado.tema = document.documentElement.dataset.tema === "escuro" ? "claro" : "escuro";
  tema(estado.tema);
  salvar();
};
App.irPara(Math.max(0, DATA.blocos.findIndex(b => "#" + b.id === location.hash)));
setInterval(App.atualizarRelogio, 500);
