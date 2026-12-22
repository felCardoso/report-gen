"use strict";
/* Base: dados, estado salvo no navegador e funções de texto. */
const DATA = JSON.parse(document.getElementById("DATA").textContent);
const App = { blocos: {}, atual: 0 };

const $ = (seletor, raiz = document) => raiz.querySelector(seletor);
const $$ = (seletor, raiz = document) => [...raiz.querySelectorAll(seletor)];

const CHAVE = "painel-1a1:" + DATA.reuniao.id + ":" + DATA.reuniao.data;
const PADRAO = { campos: {}, privadas: {}, decisoes: {}, ceo: [], relogio: { blocos: {}, ativo: null, desde: null }, tema: null, apresentacao: false, vista: "tabela" };
let estado = structuredClone(PADRAO);
try {
  Object.assign(estado, JSON.parse(localStorage.getItem(CHAVE)) || {});
} catch (e) { console.warn("Estado não carregado", e); }

function salvar() {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(estado));
  } catch (e) {
    recado("Não foi possível salvar. Baixe o registro antes de fechar.");
  }
}

function esc(v) {
  return String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
/* **negrito** e [termo|explicação] */
function rico(v) {
  return esc(String(v ?? "").trim())
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]|]+)\|([^\]]+)\]/g, '<span class="termo" tabindex="0">$1<span role="tooltip">$2</span></span>')
    .replace(/\n/g, "<br>");
}
/* Mesmo texto sem marcas, para email e exportação. */
function puro(v) {
  return String(v ?? "").trim().replace(/\*\*(.+?)\*\*/g, "$1").replace(/\[([^\]|]+)\|[^\]]+\]/g, "$1");
}

let esperaRecado;
function recado(texto) {
  const el = $("#recado");
  el.textContent = texto;
  clearTimeout(esperaRecado);
  esperaRecado = setTimeout(() => (el.textContent = ""), 3500);
}

/* Campo de texto salvo automaticamente. A cópia impressa mostra o mesmo valor. */
function campo(chave, rotulo, inicial = "") {
  const valor = estado.campos[chave] ?? inicial;
  return `<label for="c-${esc(chave)}">${esc(rotulo)}</label>
    <textarea id="c-${esc(chave)}" data-campo="${esc(chave)}">${esc(valor)}</textarea>
    <div class="copia-impressa">${esc(valor)}</div>`;
}
function valorCampo(chave, inicial = "") {
  return (estado.campos[chave] ?? inicial).trim();
}
