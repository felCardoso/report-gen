/* Indicadores do contrato de gestão: cartões, tabela e detalhe. */
const STATUS_IND = { ok: "Na meta", atencao: "Atenção", critico: "Crítico" };
const ICONE_STATUS = { ok: "circle-check", atencao: "triangle-alert", critico: "circle-x" };
const selo = i => `<span class="status ${i.status}">${icone(ICONE_STATUS[i.status])}${STATUS_IND[i.status]}</span>`;

App.blocos.indicadores = () => {
  const cartoes = estado.vista === "cartoes";
  return `<div class="alternar" role="group" aria-label="Forma de ver">
      <button type="button" data-vista="tabela" aria-pressed="${!cartoes}">${icone("list")}Lista</button>
      <button type="button" data-vista="cartoes" aria-pressed="${cartoes}">${icone("layout-grid")}Cartões</button>
    </div>
    <div class="cartoes vista-cartoes" ${cartoes ? "" : "hidden"}>
    ${DATA.indicadores.map(i => `<button type="button" class="indicador" data-indicador="${esc(i.id)}">
      <span>${esc(i.nome)}</span><strong>${esc(i.texto.realizado)}</strong>
      <small>Meta ${esc(i.texto.meta)}</small>${selo(i)}</button>`).join("")}
    </div>
    <table class="vista-tabela empilha" ${cartoes ? "hidden" : ""}><thead><tr>
      <th>Indicador</th><th class="num">Realizado</th><th class="num">Meta</th><th class="num so-impressao">Anterior</th><th>Status</th><th class="so-impressao">Análise</th></tr></thead><tbody>
    ${DATA.indicadores.map(i => `<tr><td><button type="button" class="link so-tela" data-indicador="${esc(i.id)}">${esc(i.nome)}</button><span class="copia-impressa">${esc(i.nome)}</span></td>
      <td class="num realizado" data-rotulo="Realizado">${esc(i.texto.realizado)}</td><td class="num" data-rotulo="Meta">${esc(i.texto.meta)}</td>
      <td class="num so-impressao" data-rotulo="Anterior">${esc(i.texto.anterior)}</td><td>${selo(i)}</td><td class="so-impressao" data-rotulo="Análise">${rico(i.analise)}</td></tr>`).join("")}
    </tbody></table>
    ${campo("indicadores", "Anotações sobre os indicadores")}`;
};

App.abrirDetalhe = id => {
  const i = DATA.indicadores.find(x => x.id === id);
  if (!i) return;
  const maximo = Math.max(...i.historico.map(h => Math.abs(h.valor)), 1);
  const d = $("#detalhe");
  d.innerHTML = `<h2 id="detalhe-titulo">${esc(i.nome)}</h2>
    <p>${selo(i)} Realizado <strong>${esc(i.texto.realizado)}</strong>, meta ${esc(i.texto.meta)}, anterior ${esc(i.texto.anterior)}. ${i.sentido === "maior" ? "Quanto maior, melhor." : "Quanto menor, melhor."}</p>
    ${i.historico.length ? `<div class="historico">${i.historico.map(h =>
      `<div><span>${esc(h.texto)}</span><i style="height:${(Math.abs(h.valor) / maximo) * 70}%"></i><span>${esc(h.periodo)}</span></div>`).join("")}</div>` : ""}
    <p>${rico(i.analise)}</p>
    <p><small>Referência: ${esc(i.referencia)}. Fonte: ${esc(i.fonte)}.</small></p>
    <form method="dialog"><button class="botao primario">Fechar (Esc)</button></form>`;
  d.showModal();
};
