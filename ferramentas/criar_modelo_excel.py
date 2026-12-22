"""Cria dados/indicadores.xlsx com dados FICTÍCIOS. Use como modelo.

Atenção: substitui o arquivo existente somente com a opção --substituir.
"""
import sys
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill

DESTINO = Path(__file__).resolve().parent.parent / "dados" / "indicadores.xlsx"

INDICADORES = [
    ["id", "nome", "unidade", "meta", "realizado", "anterior", "sentido", "tolerancia", "referencia", "fonte", "analise"],
    ["ind01", "Entregas no prazo", "%", 90, 92, 88, "maior", 5, "dez/2026", "Sistema de projetos (exemplo)", "Meta cumprida no período."],
    ["ind02", "Prazo médio de atendimento", "dias", 5, 6.8, 6.1, "menor", 10, "dez/2026", "Sistema de chamados (exemplo)", "A fila crítica cresceu."],
    ["ind03", "Satisfação do cliente interno", "%", 85, 82, 84, "maior", 5, "4º tri/2026", "Pesquisa interna (exemplo)", "Queda leve em relação ao período anterior."],
    ["ind04", "Execução do orçamento", "%", 95, 81, 74, "maior", 8, "dez/2026", "Controladoria (exemplo)", "Duas compras foram adiadas."],
    ["ind05", "Custo por atendimento", "R$", 42, 39.5, 41.2, "menor", 5, "dez/2026", "Controladoria (exemplo)", "Redução com a automação."],
]
HISTORICO = {
    "ind01": [84, 86, 85, 88, 92],
    "ind02": [5.4, 5.6, 5.9, 6.1, 6.8],
    "ind03": [86, 85, 85, 84, 82],
    "ind04": [40, 52, 63, 74, 81],
    "ind05": [44, 43.1, 42, 41.2, 39.5],
}


def aba(ws, linhas, larguras):
    for linha in linhas:
        ws.append(linha)
    for celula in ws[1]:
        celula.font = Font(bold=True, color="FFFFFF")
        celula.fill = PatternFill("solid", fgColor="05662B")
    for i, largura in enumerate(larguras):
        ws.column_dimensions[chr(65 + i)].width = largura
    ws.freeze_panes = "B2"


def main():
    if DESTINO.exists() and "--substituir" not in sys.argv:
        sys.exit(f"{DESTINO} já existe. Use --substituir para apagar e criar de novo.")
    wb = Workbook()
    wb.active.title = "indicadores"
    aba(wb.active, INDICADORES, [9, 32, 10, 9, 11, 10, 9, 11, 13, 32, 44])
    meses = ["ago/2026", "set/2026", "out/2026", "nov/2026", "dez/2026"]
    linhas = [["id", "periodo", "valor"]]
    for ident, valores in HISTORICO.items():
        linhas += [[ident, m, v] for m, v in zip(meses, valores)]
    aba(wb.create_sheet("historico"), linhas, [9, 12, 10])
    DESTINO.parent.mkdir(exist_ok=True)
    wb.save(DESTINO)
    print(f"Criado: {DESTINO}")


if __name__ == "__main__":
    main()
