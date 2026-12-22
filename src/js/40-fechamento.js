/* Email de follow-up e exportação. As notas privadas nunca entram aqui. */
function registro() {
  const bloco = tipo => DATA.blocos.filter(b => b.tipo === tipo);
  return {
    esquema: "painel-1a1/v1",
    reuniao: { titulo: DATA.reuniao.titulo, data: DATA.reuniao.data, participantes: DATA.reuniao.participantes, dados_de_exemplo: !!DATA.reuniao.exemplo },
    tempos: {
      unidade: "segundos",
      previsto_total: TOTAL,
      usado_total: decorrido(),
      blocos: DATA.blocos.map(b => ({ id: b.id, titulo: b.titulo, previsto: b.minutos * 60, usado: Math.floor(gasto(b.id) / 1000) }))
    },
    checkin: valorCampo("checkin"),
    indicadores: DATA.indicadores.map(i => ({ id: i.id, nome: i.nome, unidade: i.unidade, meta: i.meta, realizado: i.realizado,
      anterior: i.anterior, sentido: i.sentido, status: i.status, referencia: i.referencia, fonte: i.fonte, analise: i.analise })),
    anotacoes_indicadores: valorCampo("indicadores"),
    deliberacoes: todasDecisoes().map(d => ({ id: d.id, titulo: puro(d.titulo), recomendacao: puro(d.recomendacao),
      resultado: estado.decisoes[d.id] || "pendente", nota: valorCampo("nota:" + d.id) })),
    atualizacoes: bloco("atualizacoes").flatMap(b => b.itens || []).map(i => ({ tema: puro(i.tema), onde_estamos: puro(i.onde_estamos), proximo_passo: puro(i.proximo_passo) })),
    anotacoes_atualizacoes: valorCampo("atualizacoes"),
    lista_ceo: listaCEO().map(i => i.texto),
    pdi: { acoes: bloco("pdi").flatMap(b => b.acoes || []), feedback: valorCampo("feedback"),
      rascunho: valorCampo("pdi", bloco("pdi")[0]?.rascunho || "") }
  };
}

function email() {
  const r = registro();
  const linhas = [`Assunto: Follow-up da ${r.reuniao.titulo} de ${dataBR()}`, "", `Olá, ${r.reuniao.participantes?.superior}.`, "",
    "Segue o resumo da nossa conversa."];
  const secao = (titulo, itens) => { if (itens.length) linhas.push("", titulo, ...itens); };
  secao("Decisões:", r.deliberacoes.map(d => `- ${d.titulo}: ${ESCOLHAS[d.resultado] || "Pendente"}${d.nota ? ". " + d.nota : ""}`));
  secao("Indicadores fora da meta:", DATA.indicadores.filter(i => i.status !== "ok")
    .map(i => `- ${i.nome}: ${i.texto.realizado} (meta ${i.texto.meta}), ${STATUS_IND[i.status].toLowerCase()}`));
  secao("Anotações sobre os indicadores:", r.anotacoes_indicadores ? [r.anotacoes_indicadores] : []);
  secao("Próximos passos:", r.atualizacoes.map(a => `- ${a.tema}: ${a.proximo_passo}`));
  secao("Anotações das atualizações:", r.anotacoes_atualizacoes ? [r.anotacoes_atualizacoes] : []);
  secao("Para levar ao CEO:", r.lista_ceo.map(t => "- " + t));
  linhas.push("", "Obrigado.", r.reuniao.participantes?.lider || "");
  return linhas.join("\n");
}

App.blocos.fechamento = () => `<label for="email">Email de follow-up</label>
  <textarea id="email" readonly></textarea><div class="copia-impressa" id="email-impresso"></div>
  <p><small>O texto se atualiza com as decisões e as notas. As notas privadas não entram.</small></p>
  <div class="acoes">
    <button type="button" class="botao primario" data-acao="copiar">${icone("copy")}Copiar email</button>
    <button type="button" class="botao" data-acao="txt">${icone("download")}Baixar email (TXT)</button>
    <button type="button" class="botao" data-acao="json">${icone("download")}Baixar registro (JSON)</button>
    <button type="button" class="botao" data-acao="copiar-json">${icone("copy")}Copiar JSON para o chat</button>
  </div>`;

App.desenharEmail = () => {
  const alvo = $("#email");
  if (!alvo) return;
  alvo.value = email();
  $("#email-impresso").textContent = alvo.value;
};

async function copiar(texto) {
  try {
    await navigator.clipboard.writeText(texto);
  } catch (e) {
    const area = document.createElement("textarea");
    area.value = texto;
    document.body.append(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    if (!ok) return recado("Não foi possível copiar. Use o botão de baixar.");
  }
  recado("Copiado");
}
function baixar(extensao, texto, tipo) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([texto], { type: tipo + ";charset=utf-8" }));
  a.download = `${DATA.reuniao.id}-${DATA.reuniao.data}.${extensao}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  recado("Arquivo baixado");
}
App.acoes = {
  copiar: () => copiar(email()),
  txt: () => baixar("txt", email(), "text/plain"),
  json: () => baixar("json", JSON.stringify(registro(), null, 2), "application/json"),
  "copiar-json": () => copiar(JSON.stringify(registro(), null, 2))
};
