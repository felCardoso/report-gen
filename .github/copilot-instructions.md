# Painel 1:1: instruções para o assistente

Este projeto gera um único arquivo HTML, offline, para uma reunião 1:1. Responda em português.

## Onde mudar cada coisa

| Pedido | Arquivo |
|---|---|
| Ordem e minutos da pauta | `conteudo/pauta.yaml` |
| Textos, decisões, PDI | `conteudo/blocos/*.yaml` |
| Título, data, horário, nomes | `conteudo/reuniao.yaml` |
| Números | `dados/indicadores.xlsx` |
| Cores e fontes | `src/css/00-tokens.css` |
| Layout | `src/css/20-layout.css` |
| Aparência dos blocos | `src/css/30-blocos.css` |
| Celular / impressão | `src/css/80-celular.css`, `src/css/90-impressao.css` |
| Abertura, check-in, atualizações, PDI | `src/js/10-blocos-simples.js` |
| Indicadores | `src/js/20-indicadores.js` |
| Decisões e lista do CEO | `src/js/30-decisoes.js` |
| Email e exportação | `src/js/40-fechamento.js` |
| Cronômetro | `src/js/50-relogio.js` |
| Navegação e atalhos | `src/js/90-app.js` |

## Regras

- Não edite `dist/painel.html`. Ele é gerado por `python build.py`.
- Não use bibliotecas externas nem links para a internet.
- Notas privadas (`estado.privadas`) nunca entram no email, na exportação nem na impressão.
- Todo texto que vai para o HTML passa por `esc()` ou `rico()`.
- Números no texto usam `{{id.campo}}`. Não digite o número à mão.
- O CSS e o JS são juntados em ordem alfabética dos arquivos.
