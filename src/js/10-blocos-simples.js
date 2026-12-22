/* Abertura, check-in, atualizações e PDI. Cada função devolve o HTML do bloco. */
function horarios() {
  const [h, m] = String(DATA.reuniao.hora_inicio).split(":").map(Number);
  let minutos = h * 60 + m;
  const hora = t => String(Math.floor(t / 60) % 24).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0");
  return DATA.blocos.map(b => ({ bloco: b, inicio: hora(minutos), fim: hora((minutos += b.minutos)) }));
}
const dataBR = () => String(DATA.reuniao.data).split("-").reverse().join("/");

App.blocos.abertura = () => {
  const p = DATA.reuniao.participantes || {};
  return `<p>${esc(dataBR())}, ${esc(p.lider)} e ${esc(p.superior)}</p>
    <table class="agenda"><thead><tr><th>Horário</th><th>Bloco</th><th class="num">Minutos</th></tr></thead><tbody>
    ${horarios().map((h, i) => `<tr><td>${h.inicio} a ${h.fim}</td>
      <td><button type="button" class="link so-tela" data-ir="${i}">${esc(h.bloco.titulo)}</button><span class="copia-impressa">${esc(h.bloco.titulo)}</span></td>
      <td class="num">${h.bloco.minutos}</td></tr>`).join("")}
    </tbody></table>`;
};

App.blocos.checkin = b => `<ul class="perguntas">${(b.perguntas || []).map(p => `<li>${rico(p)}</li>`).join("")}</ul>
  ${campo("checkin", "Anotações do check-in")}`;

App.blocos.atualizacoes = b => `<table class="empilha"><thead><tr><th>Tema</th><th>Onde estamos</th><th>Próximo passo</th></tr></thead><tbody>
  ${(b.itens || []).map(i => `<tr><td><strong>${rico(i.tema)}</strong></td>
    <td data-rotulo="Onde estamos">${rico(i.onde_estamos)}</td><td data-rotulo="Próximo passo">${rico(i.proximo_passo)}</td></tr>`).join("")}
  </tbody></table>${campo("atualizacoes", "Anotações das atualizações")}`;

const STATUS_PDI = { concluido: "Concluído", andamento: "Em andamento", atencao: "Atenção", nao_iniciado: "Não iniciado" };
App.blocos.pdi = b => `<table class="empilha"><thead><tr><th>Ação</th><th>Competência</th><th>Prazo</th><th>Status</th></tr></thead><tbody>
  ${(b.acoes || []).map(a => `<tr><td>${rico(a.acao)}</td><td data-rotulo="Competência">${rico(a.competencia)}</td>
    <td data-rotulo="Prazo">${esc(a.prazo)}</td><td><span class="status ${a.status}">${STATUS_PDI[a.status]}</span></td></tr>`).join("")}
  </tbody></table>
  <h3>Perguntas para ${esc(DATA.reuniao.participantes?.superior)}</h3>
  <ul class="perguntas">${(b.perguntas || []).map(p => `<li>${rico(p)}</li>`).join("")}</ul>
  ${campo("feedback", "Feedback recebido")}
  ${campo("pdi", "Rascunho do PDI (Plano de Desenvolvimento Individual)", b.rascunho || "")}`;
