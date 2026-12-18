# Debate: "Chef Mania" é uma boa ideia de jogo para lucrar?

## Proposição
- **Original:** "Essa ideia é boa para um jogo mobile focado em lucro, viciante, possivelmente de vida curta."
- **Reescrita testável:**
  > Uma linha de montagem de pratos infinita (sort + Overcooked), com monetização de anúncios no estilo Block Blast
  > e meta de café idle no estilo Café Mania, consegue, **com o orçamento e a equipe que temos**, chegar a
  > **D1 ≥ 35%** e **LTV maior que o custo por instalação (CPI)** dentro de 2–3 meses de produção.
- **Tipo:** previsão de causa e efeito (produto, mercado e execução). **Status: hipótese em aberto, não validada.**

---

## Melhor versão A FAVOR
- **Argumento central:**
  - Sort e montagem é o nicho que mais fatura no hybrid-casual (Pixel Flow passou de US$ 100 mi em IAP; sort virou o 3º subgênero de puzzle por IAP).
  - Comida tem apelo universal e rende criativos de anúncio baratos e virais (hambúrguer gigante empilhando).
  - A meta do café adiciona retorno diário (fogões, caixa) e um dreno de gastos (skins) que jogos só de puzzle não têm.
  - A derrota com bancada cheia é o mesmo momento de "fail offer" que gera ~33% do IAP do Pixel Flow.
- **Depende de:** o núcleo ser divertido de verdade; a meta aumentar a retenção sem diluir o foco.
- **Maior medo:** um playtest mostrar que o núcleo é raso (o toque roteia sozinho e o jogador não decide nada) e a retenção morrer no D1.

## Melhor versão CONTRA
- **Argumento central:** a ideia empilha **três jogos e dois modelos de negócio que brigam entre si**.
  1. **Escopo incompatível com "vida curta".** Um café isométrico com móveis, clientes andando, temas e fogões é um jogo inteiro. A cozinha é outro. Os campeões do hybrid-casual são focados: o Pixel Flow é fases + meta leve. Projeto de vida curta precisa sair em semanas, não em meses.
  2. **Monetizações que se contradizem.**
     - O modelo Block Blast (só anúncio, sem vidas, intersticial a cada partida) funciona com **dezenas de milhões de jogadores ativos por dia** e otimização pesada de eCPM, como os APKs mostraram. Ele paga centavos por usuário; sem escala gigante, rende quase nada.
     - Skins de café e passes vivem de **pagantes ocidentais engajados**, que odeiam anúncio agressivo.
     - Misturar os dois irrita um público e não atinge o outro.
  3. **O núcleo atual tem pouca decisão.** Se o toque **manda o ingrediente sozinho** para o prato certo, a única escolha é "tocar agora ou esperar". Os jogos de sort viciam porque **o jogador escolhe o destino**. O Overcooked vicia pela coordenação, que não cabe em um dedo só.
  4. **Muitas formas de perder ao mesmo tempo** (bancada cheia, paciência, 3 clientes perdidos, ordem da receita). É carga cognitiva alta para jogador casual e passa sensação de injustiça.
  5. **Economia sem dreno claro.** Cozinha e café geram moedas; se o café rende parado, ele pode **canibalizar** a partida (por que jogar, se o café paga sozinho?).
  6. **Distribuição.** Lucro de jogo casual = (LTV − CPI) × volume. **Sem orçamento de aquisição** (UA), nenhum design salva: a descoberta orgânica de um jogo novo é praticamente zero.
- **Depende de:** benchmarks de mercado e da realidade de escopo e orçamento.
- **Maior medo:** um teste barato de CPI mostrar instalação barata (< US$ 0,40) e um protótipo mostrar D1 alto. Isso derrubaria os pontos 2 e 6.

---

## Premissas escondidas
| Tipo | Premissa | Status |
|---|---|---|
| Fato | Sort/montagem é um nicho em alta | ✅ dados AppMagic/Sensor Tower |
| Causa | Somar meta de café **aumenta** a receita, em vez de diluir o foco | ❓ não provado; depende da execução |
| Causa | Copiar o modelo de anúncios do Block Blast gera receita relevante **sem a escala dele** | ❌ provavelmente falso |
| Escala | Conseguimos produzir a arte isométrica do café em pouco tempo | ❓ arriscado |
| Execução | Existe verba para teste de CPI e para UA | ❓ **não definido — premissa crítica** |
| Operação | Vida curta + conteúdo infinito procedural é compatível | ✅ procedural barateia o conteúdo |

## Evidência necessária
- **Já temos:** tendências de gênero, padrões de monetização dos concorrentes (APKs), modelo do Café Mania.
- **Falta (barato):**
  1. **Protótipo do núcleo jogável** (só a cozinha), testado por 5–10 pessoas, medindo partidas por sessão, "só mais uma" e duração.
  2. **Teste de criativo/CPI:** 3 vídeos de 15 s do núcleo no Meta/TikTok com ~US$ 100–300, medindo CPI e CTR **antes** de construir a meta. É prática padrão de publisher hybrid-casual.
- **Falta (caro):** soft launch com D1/D7/ARPDAU reais.
- **Não vale como evidência:** "eu acho viciante", o design no papel, este debate.

## Objeções mais fortes
- **Contra o lado A FAVOR:** "o nicho fatura" não significa "o NOSSO jogo vai faturar". O Pixel Flow fatura pela execução e pela UA da Loom/Scopely, não pelo gênero.
- **Contra o lado CONTRA:** escopo e conflito de modelos se resolvem por **fases**: lançar só a cozinha com meta mínima e decidir entre IAP-pesado e ads-pesado com dados do soft launch, como todo publisher faz. Isso derruba a crítica de "três jogos" sem matar a ideia.

## Condições para recuar ou desistir
- **Reformular o núcleo se:** no playtest, D1 < 30% ou menos de 2 partidas por sessão.
- **Trocar tema ou mecânica se:** o CPI de teste ficar acima de US$ 1 (EUA) ou US$ 0,30 (BR) com CTR baixo.
- **Cortar o café se:** a meta não mover a retenção D7 em pelo menos 3 pontos no teste A/B.
- **Abandonar o modelo Block Blast se:** o ARPDAU de anúncios ficar abaixo de US$ 0,03 no soft launch. Nesse caso, vira IAP-pesado (estilo Pixel Flow).

---

## Conclusão mais estável
> **A direção é boa (comida + montagem + fail offer); o pacote atual é ruim.** Grande demais para "vida curta"
> e com dois modelos de monetização brigando. A versão defensável é:
> 1. **Núcleo primeiro, com mais decisão:** o jogador **escolhe o prato** (toca no ingrediente e depois no prato, ou arrasta). O roteamento automático sai.
> 2. **Uma condição principal de derrota** (bancada cheia). A paciência só reduz gorjeta, não mata a partida.
> 3. **Monetização híbrida estilo Pixel Flow** (fail offer + rewarded + IAP), não Block Blast puro. Intersticial moderado.
> 4. **Café como meta LEVE no lançamento:** uma tela, decoração com estrelas e 1–2 fogões com tempo real. Isométrico completo e skins só se o D7 justificar.
> 5. **Validar antes de construir:** protótipo jogável + teste de CPI com US$ 100–300.
