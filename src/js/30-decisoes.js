/* Deliberações e lista para o CEO. */
const ESCOLHAS = { aprovado: "Aprovado", ajuste: "Aprovado com ajuste", ceo: "Levar ao CEO", adiar: "Rever / adiar" };
const todasDecisoes = () => DATA.blocos.flatMap(b => b.decisoes || []);

App.blocos.deliberacoes = b => (b.decisoes || []).map(d => `<article class="decisao">
  <h3>${rico(d.titulo)}</h3>
  <p class="recomendacao"><strong>Recomendação:</strong> ${rico(d.recomendacao)}</p>
  <details class="contexto"><summary>${icone("chevron-down")}Contexto e opções</summary>
    <dl><dt>Contexto</dt><dd>${rico(d.contexto)}</dd><dt>Por que agora</dt><dd>${rico(d.por_que_agora)}</dd>
      <dt>Opções</dt><dd><ol>${(d.opcoes || []).map(o => `<li>${rico(o)}</li>`).join("")}</ol></dd></dl></details>
  <div class="escolhas" role="group" aria-label="Decisão">
    ${Object.entries(ESCOLHAS).map(([k, v]) => `<button type="button" class="botao" data-decisao="${esc(d.id)}" data-escolha="${k}" aria-pressed="${estado.decisoes[d.id] === k}">${v}</button>`).join("")}
  </div>
  ${campo("nota:" + d.id, "Notas da decisão")}
</article>`).join("");

function listaCEO() {
  const fixos = DATA.blocos.filter(b => b.tipo === "ceo").flatMap(b => b.itens || []).map(t => ({ texto: puro(t) }));
  const decisoes = todasDecisoes().filter(d => estado.decisoes[d.id] === "ceo").map(d => {
    const nota = valorCampo("nota:" + d.id);
    return { texto: puro(d.titulo) + (nota ? ": " + nota : "") };
  });
  return [...decisoes, ...fixos, ...estado.ceo.map((texto, indice) => ({ texto, indice }))];
}

App.blocos.ceo = () => `<div id="itens-ceo"></div>
  <form class="linha-add" id="form-ceo"><input type="text" id="novo-ceo" aria-label="Novo item para o CEO" placeholder="Novo item para o CEO">
  <button class="botao">${icone("plus")}Adicionar</button></form>`;

App.desenharCEO = () => {
  const alvo = $("#itens-ceo");
  if (!alvo) return;
  const itens = listaCEO();
  alvo.innerHTML = itens.length
    ? `<ul class="lista-ceo">${itens.map(i => `<li>${esc(i.texto)}${i.indice === undefined ? "" : ` <button type="button" class="link" data-remover-ceo="${i.indice}" aria-label="Remover ${esc(i.texto)}">${icone("x")}</button>`}</li>`).join("")}</ul>`
    : "<p>Nenhum item. Marque uma decisão como “Levar ao CEO” ou adicione um item abaixo.</p>";
};
