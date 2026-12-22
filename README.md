# Painel 1:1

Gera `dist/painel.html`: um arquivo único que abre no navegador, sem internet.

## Como gerar

Precisa de Python 3.10 ou mais novo.

```
python -m pip install -r requirements.txt
python build.py
```

Abra `dist/painel.html` no Edge ou no Chrome.

## Como preparar uma reunião

1. Atualize `dados/indicadores.xlsx`.
2. Atualize `conteudo/reuniao.yaml`. Mude o `id` ou a `data` para começar sem as notas antigas.
3. Edite `conteudo/blocos/`. O menu segue a ordem dos nomes dos arquivos.
4. Execute `python build.py`.

## Excel

Aba `indicadores`:

| Coluna | Conteúdo |
|---|---|
| id | Código usado nos textos, por exemplo `ind01` |
| nome | Nome do indicador |
| unidade | `%`, `R$`, `dias` ou vazio |
| meta, realizado, anterior | Números. Células formatadas como percentual também funcionam |
| sentido | `maior` (quanto maior, melhor) ou `menor` |
| tolerancia | Folga para o status "atenção", em % da meta. Vazio = 5 |
| referencia, fonte, analise | Textos livres |

Aba `historico` (opcional): `id`, `periodo`, `valor`. Aparece no detalhe do indicador.

`python ferramentas/criar_modelo_excel.py` cria um modelo com dados fictícios.

## Sintaxe dos textos

| Recurso | Sintaxe |
|---|---|
| Negrito | `**texto**` |
| Tooltip | `[termo\|explicação]` |
| Número da base | `{{ind01.realizado}}` |
| Número com formato | `{{ind01.realizado:pct}}` (`pct`, `brl`, `num`) |

Se a referência não existir, o `build.py` para e mostra o arquivo com o erro.

## Atalhos

| Tecla | Ação |
|---|---|
| ← → | Seção anterior ou próxima |
| P | Modo apresentação |
| Esc | Fecha o detalhe ou sai do campo de texto |

O botão "Mais" contém Zerar cronômetro, Tema e Imprimir / PDF.

Ícones: Lucide (`src/js/05-icones.js`). Fontes: Inter e Poppins.

## Notas e privacidade

- O navegador guarda as notas neste computador. Elas não ficam no arquivo HTML.
- O modo apresentação esconde as notas privadas na tela. Ele não é uma proteção de segurança.
- Limpar os dados do navegador apaga as notas. Baixe o JSON no fim da reunião.
