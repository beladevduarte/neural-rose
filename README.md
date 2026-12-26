<div align="center">
<img src="docs/rosa.svg" width="72" alt="">

# Neural Rose

**Análise de risco de fornecedores em que cada ponto do score tem explicação**

[Abrir a demonstração](https://beladevduarte.github.io/neural-rose/) · [Como o score é calculado](#como-o-score-é-calculado) · [Rodar no seu computador](#rodar-no-seu-computador)

[![testes](https://github.com/beladevduarte/neural-rose/actions/workflows/testes.yml/badge.svg)](https://github.com/beladevduarte/neural-rose/actions/workflows/testes.yml)
</div>

![Painel com nove fornecedores fictícios, score de hoje, projeção de 6 meses e decisão sugerida](docs/painel.png)

> [!NOTE]
> **Este é um protótipo com dados simulados.** As empresas são fictícias, e nenhuma fonte pública é consultada. Os CNPJs de exemplo têm dígito verificador errado de propósito, para não coincidirem com os de empresas reais.

## O problema

Uma empresa que contrata muitos fornecedores costuma descobrir tarde que um deles perdeu uma certidão, foi sancionado ou está perto de quebrar. O Neural Rose reúne esses sinais em um score de 0 a 100, mostra para onde ele está indo e sugere uma decisão.

O projeto nasceu no hackathon WeHandle × PUC-Campinas, em 20 de junho de 2026.

## O que dá para fazer

| Tela | Para que serve |
| --- | --- |
| **Painel** | Comparar os fornecedores: score de hoje, projeção e decisão |
| **Analisar** | Abrir a ficha de uma empresa e ver de onde saiu cada ponto |
| **Simulador** | Testar cenários, como uma sanção ou a regularização fiscal |
| **Ranking** | Ordenar do menor para o maior risco |
| **Alertas** | Ver o que exige ação primeiro |

A ficha também tem um investigador, que responde a perguntas com os números da empresa. Ele funciona por regras e não usa modelo de linguagem.

| Ficha do fornecedor | Simulador de cenários |
| --- | --- |
| ![Score 72, radar com sete eixos e a lista de apontamentos](docs/ficha.png) | ![Lista de cenários e o score recalculado](docs/simulador.png) |

## Como o score é calculado

Cada eixo começa em 100 e perde os pontos dos apontamentos encontrados. O score é a média ponderada:

| Fiscal | Jurídico | Societário | Solvência | Compliance | Operacional | Cyber |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 20% | 20% | 15% | 15% | 15% | 10% | 5% |

- **Níveis:** baixo risco a partir de 80, médio a partir de 65, alto a partir de 45 e crítico abaixo disso.
- **Sanção:** uma empresa em lista de sanções fica limitada a 40, por melhores que sejam os outros eixos.
- **Projeção:** regressão linear sobre 12 meses, com intervalo de previsão de 90%. Ela estende a tendência e não prevê fatos novos.
- **Decisão:** considera o score de hoje, a projeção e a sanção. Quem está bem hoje, mas cai rápido, vai para revisão.

Os pesos e os limites foram escolhidos para o protótipo. Usar em decisões reais exigiria calibrá-los com histórico de fornecedores.

## Como está organizado

```
index.html            estrutura da página e política de segurança (CSP)
estilo.css            visual, com versão para celular
js/motor.js           cálculo do score, projeção, decisão e cenários
js/dados.js           as nove empresas fictícias
js/cnpj.js            formatação e validação, inclusive do CNPJ alfanumérico
js/graficos.js        gráficos em SVG
js/investigador.js    respostas por regras
js/app.js             telas e navegação
testes/               testes do cálculo, dos dados e do CNPJ
```

O cálculo não conhece a tela, por isso pode ser testado sozinho. São JavaScript, HTML e CSS puros, sem dependências nem etapa de compilação. Os testes também conferem se algum CNPJ da base passaria por verdadeiro.

## Rodar no seu computador

Com [Node.js](https://nodejs.org) 22 ou mais novo:

```bash
npm start
npm test
```

O primeiro comando abre a demonstração em `http://localhost:4173`.

## O que mudou desde o hackathon

A versão do hackathon era uma tela com números fixos e sugeria uma consulta à Receita que não existia. Nesta versão:

- o score passou a ser calculado, e cada ponto perdido aparece na ficha;
- a projeção sai do histórico e mostra a margem de erro;
- as empresas citadas deram lugar a empresas fictícias;
- a interface informa que os dados são simulados;
- o texto digitado na conversa não é mais interpretado como HTML;
- a tela funciona no celular e pelo teclado.

## Limites

- Não há integração com Receita Federal, CEIS, CNEP ou qualquer outra base.
- Os apontamentos e os pontos de cada um foram escritos à mão.
- A projeção usa só o histórico do score.

## Licença

Todos os direitos reservados. O código está público para leitura e avaliação; para reutilizar, peça autorização. Veja o arquivo [LICENSE](LICENSE).
