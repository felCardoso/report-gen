"""Gera dist/painel.html a partir de conteudo/ e dados/indicadores.xlsx.

Uso: python build.py
"""
import base64
import datetime as dt
import json
import re
import sys
from pathlib import Path

try:
    import yaml
    from openpyxl import load_workbook
except ImportError:
    sys.exit("Faltam bibliotecas. Execute: python -m pip install -r requirements.txt")

RAIZ = Path(__file__).resolve().parent
SRC = RAIZ / "src"
EXCEL = RAIZ / "dados" / "indicadores.xlsx"
SAIDA = RAIZ / "dist" / "painel.html"

OBRIGATORIAS = ["id", "nome", "unidade", "meta", "realizado", "sentido"]
TIPOS = {"abertura", "checkin", "indicadores", "deliberacoes", "atualizacoes", "ceo", "pdi", "fechamento"}
STATUS_PDI = {"concluido", "andamento", "atencao", "nao_iniciado"}
ROTULOS = {"ok": "na meta", "atencao": "em atenção", "critico": "crítico"}
REFERENCIA = re.compile(r"\{\{\s*([\w-]+)\.(\w+)(?::(\w+))?\s*\}\}")


class Erro(Exception):
    pass


def numero(valor, casas=None):
    """Formata no padrão brasileiro: 1.234,5"""
    if casas is None:
        casas = 0 if float(valor).is_integer() else 1 if round(valor, 1) == round(valor, 2) else 2
    return f"{valor:,.{casas}f}".replace(",", "_").replace(".", ",").replace("_", ".")


def formatar(valor, unidade):
    if valor is None:
        return "sem dado"
    if unidade == "%":
        return f"{numero(valor)}%"
    if unidade == "R$":
        return f"R$ {numero(valor, 2)}"
    return f"{numero(valor)} {unidade}".strip()


def ler_aba(ws):
    """Lê uma aba como lista de dicionários. Percentual do Excel (0,92) vira 92."""
    linhas = ws.iter_rows()
    cabecalho = [str(c.value or "").strip().lower() for c in next(linhas, [])]
    for n, linha in enumerate(linhas, start=2):
        if all(c.value in (None, "") for c in linha):
            continue
        item = {"_linha": n}
        for nome, celula in zip(cabecalho, linha):
            valor = celula.value
            if isinstance(valor, str):
                valor = valor.strip()
                if valor.startswith("="):
                    raise Erro(f"Excel, célula {celula.coordinate}: fórmula sem valor calculado. Abra e salve no Excel.")
            elif isinstance(valor, (int, float)) and "%" in celula.number_format:
                valor = round(valor * 100, 4)
            elif isinstance(valor, dt.datetime):
                valor = valor.strftime("%m/%Y")
            item[nome] = valor
        yield item


def ler_numero(item, campo, obrigatorio=False):
    valor = item.get(campo)
    if valor in (None, ""):
        if obrigatorio:
            raise Erro(f"Excel, linha {item['_linha']}: falta o valor de '{campo}'.")
        return None
    if not isinstance(valor, (int, float)):
        raise Erro(f"Excel, linha {item['_linha']}: '{campo}' deve ser um número, mas é '{valor}'.")
    return valor


def calcular_status(meta, realizado, sentido, tolerancia):
    """ok = cumpriu a meta; atencao = dentro da tolerância (% da meta); critico = fora."""
    falta = meta - realizado if sentido == "maior" else realizado - meta
    if falta <= 0:
        return "ok"
    return "atencao" if falta <= abs(meta) * tolerancia / 100 else "critico"


def ler_indicadores():
    if not EXCEL.exists():
        raise Erro(f"Não encontrei {EXCEL}. Execute: python ferramentas/criar_modelo_excel.py")
    wb = load_workbook(EXCEL, data_only=True)
    if "indicadores" not in wb.sheetnames:
        raise Erro("O Excel precisa de uma aba chamada 'indicadores'.")
    indicadores = {}
    for item in ler_aba(wb["indicadores"]):
        faltam = [c for c in OBRIGATORIAS if c not in item]
        if faltam:
            raise Erro(f"Aba 'indicadores' sem as colunas: {', '.join(faltam)}")
        ident = str(item["id"] or "")
        if not re.fullmatch(r"[\w-]+", ident):
            raise Erro(f"Excel, linha {item['_linha']}: id inválido '{ident}'.")
        if ident in indicadores:
            raise Erro(f"Excel, linha {item['_linha']}: id repetido '{ident}'.")
        sentido = str(item["sentido"] or "").lower()
        if sentido not in ("maior", "menor"):
            raise Erro(f"Excel, linha {item['_linha']}: 'sentido' deve ser 'maior' ou 'menor'.")
        unidade = str(item["unidade"] or "")
        meta = ler_numero(item, "meta", True)
        realizado = ler_numero(item, "realizado", True)
        anterior = ler_numero(item, "anterior")
        tolerancia = ler_numero(item, "tolerancia")
        indicadores[ident] = {
            "id": ident,
            "nome": str(item["nome"]),
            "unidade": unidade,
            "meta": meta,
            "realizado": realizado,
            "anterior": anterior,
            "sentido": sentido,
            "status": calcular_status(meta, realizado, sentido, 5 if tolerancia is None else tolerancia),
            "referencia": str(item.get("referencia") or ""),
            "fonte": str(item.get("fonte") or ""),
            "analise": str(item.get("analise") or ""),
            "texto": {
                "meta": formatar(meta, unidade),
                "realizado": formatar(realizado, unidade),
                "anterior": formatar(anterior, unidade),
            },
            "historico": [],
        }
    if "historico" in wb.sheetnames:
        for item in ler_aba(wb["historico"]):
            alvo = indicadores.get(str(item.get("id")))
            if alvo is None:
                raise Erro(f"Aba 'historico', linha {item['_linha']}: id desconhecido '{item.get('id')}'.")
            valor = ler_numero(item, "valor", True)
            alvo["historico"].append(
                {"periodo": str(item.get("periodo") or ""), "valor": valor, "texto": formatar(valor, alvo["unidade"])}
            )
    return indicadores


def substituir(valor, indicadores, origem):
    """Troca {{id.campo}} pelo valor da base, em qualquer texto do bloco."""
    if isinstance(valor, dict):
        return {k: substituir(v, indicadores, origem) for k, v in valor.items()}
    if isinstance(valor, list):
        return [substituir(v, indicadores, origem) for v in valor]
    if not isinstance(valor, str):
        return valor

    def trocar(m):
        ident, campo, formato = m.groups()
        ind = indicadores.get(ident)
        if ind is None or campo not in ind or campo in ("texto", "historico"):
            raise Erro(f"{origem}: {m.group(0)} não existe na base.")
        v = ind[campo]
        if formato:
            unidades = {"pct": "%", "brl": "R$", "num": ""}
            if formato not in unidades or not isinstance(v, (int, float)):
                raise Erro(f"{origem}: formato inválido em {m.group(0)}. Use pct, brl ou num em um número.")
            return formatar(v, unidades[formato])
        if campo == "status":
            return ROTULOS[v]
        return ind["texto"].get(campo, str(v))

    texto = REFERENCIA.sub(trocar, valor)
    if "{{" in texto:
        raise Erro(f"{origem}: referência mal escrita perto de '{texto[texto.index('{{'):][:30]}'.")
    return texto


def ler_yaml(caminho):
    try:
        dados = yaml.safe_load(caminho.read_text(encoding="utf-8"))
    except yaml.YAMLError as e:
        raise Erro(f"{caminho.name}: erro de YAML.\n{e}")
    if not isinstance(dados, dict):
        raise Erro(f"{caminho.name}: arquivo vazio ou fora do formato.")
    return dados


def ler_pauta():
    """conteudo/pauta.yaml: lista de 'nome: minutos', na ordem da reunião."""
    try:
        linhas = yaml.safe_load((RAIZ / "conteudo" / "pauta.yaml").read_text(encoding="utf-8"))
    except (OSError, yaml.YAMLError) as e:
        raise Erro(f"pauta.yaml: não foi possível ler.\n{e}")
    if not isinstance(linhas, list) or not linhas:
        raise Erro("pauta.yaml: escreva uma lista, por exemplo '- checkin: 5'.")
    pauta = []
    for linha in linhas:
        if not isinstance(linha, dict) or len(linha) != 1:
            raise Erro(f"pauta.yaml: linha fora do formato '- nome: minutos': {linha}")
        (nome, minutos), = linha.items()
        if type(minutos) is not int or minutos <= 0:
            raise Erro(f"pauta.yaml: os minutos de '{nome}' devem ser um número inteiro maior que zero.")
        if any(nome == n for n, _ in pauta):
            raise Erro(f"pauta.yaml: '{nome}' aparece duas vezes.")
        pauta.append((str(nome), minutos))
    return pauta


def ler_blocos(indicadores):
    blocos, ids = [], set()
    pasta = RAIZ / "conteudo" / "blocos"
    for nome, minutos in ler_pauta():
        caminho = pasta / f"{nome}.yaml"
        if not caminho.is_file():
            raise Erro(f"pauta.yaml: não existe o arquivo conteudo/blocos/{nome}.yaml.")
        bloco = ler_yaml(caminho)
        tipo = bloco.get("tipo")
        if tipo not in TIPOS:
            raise Erro(f"{caminho.name}: tipo '{tipo}' desconhecido. Use: {', '.join(sorted(TIPOS))}.")
        if not bloco.get("titulo"):
            raise Erro(f"{caminho.name}: informe 'titulo'.")
        for acao in bloco.get("acoes", []):
            if acao.get("status") not in STATUS_PDI:
                raise Erro(f"{caminho.name}: status de PDI deve ser um de: {', '.join(sorted(STATUS_PDI))}.")
        for decisao in bloco.get("decisoes", []):
            ident = decisao.get("id")
            if not ident or ident in ids:
                raise Erro(f"{caminho.name}: cada decisão precisa de um 'id' único.")
            ids.add(ident)
        bloco["id"], bloco["minutos"] = nome, minutos
        blocos.append(substituir(bloco, indicadores, caminho.name))
    ocultos = sorted({p.stem for p in pasta.glob("*.yaml")} - {b["id"] for b in blocos})
    if ocultos:
        print(f"Aviso: fora da pauta: {', '.join(ocultos)}")
    return blocos


def montar():
    indicadores = ler_indicadores()
    reuniao = ler_yaml(RAIZ / "conteudo" / "reuniao.yaml")
    dados = {
        "reuniao": reuniao,
        "blocos": ler_blocos(indicadores),
        "indicadores": list(indicadores.values()),
        "gerado_em": dt.datetime.now().strftime("%d/%m/%Y %H:%M"),
    }
    # "<" escapado: nenhum texto consegue fechar a tag <script>.
    bruto = json.dumps(dados, ensure_ascii=False, default=str).replace("<", "\\u003c")
    css = "\n".join(p.read_text(encoding="utf-8") for p in sorted((SRC / "css").glob("*.css")))
    js = "\n".join(p.read_text(encoding="utf-8") for p in sorted((SRC / "js").glob("*.js")))
    # Cada __nome__ no CSS vira o arquivo src/fontes/nome.woff2 embutido.
    for fonte in (SRC / "fontes").glob("*.woff2"):
        css = css.replace(f"__{fonte.stem}__", base64.b64encode(fonte.read_bytes()).decode())
    partes = {"CSS": css, "DATA": bruto, "JS": js}
    modelo = (SRC / "template.html").read_text(encoding="utf-8")
    html = re.sub(r"__(CSS|DATA|JS)__", lambda m: partes[m.group(1)], modelo)
    SAIDA.parent.mkdir(exist_ok=True)
    SAIDA.write_text(html, encoding="utf-8")
    total = sum(b["minutos"] for b in dados["blocos"])
    print(f"Gerado: {SAIDA} ({len(dados['blocos'])} blocos, {total} min, {len(indicadores)} indicadores)")


if __name__ == "__main__":
    try:
        montar()
    except Erro as e:
        sys.exit(f"ERRO: {e}")
