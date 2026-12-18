# Chef Mania — Estratégia de monetização

Modelo **híbrido**: compras no app (a maior parte da receita) + anúncios (para quem não paga).
Cada mecanismo abaixo copia uma *estratégia* comprovada de um jogo líder. Só a estratégia: nada de arte, nome ou conteúdo deles.
Todos os números ficam em `src/economy.js` (depois vão para o Remote Config, para teste A/B).

## As duas frentes e como uma alimenta a outra

| Frente | Papel | O que o jogador ganha | Onde gasta |
|---|---|---|---|
| **Fases (Despensa)** | Diversão rápida e infinita, com pressão | moedas, estrelas, coroas do Passe, XP do Chef | vidas, continuar, reforços |
| **Café (3D)** | Meta de longo prazo, coleção e expressão | moedas do caixa, popularidade | móveis, pisos, paredes, ampliação, fogões |

O nível de Chef (subido nas fases) libera as ampliações do salão. As estrelas chamam clientes VIP. O Passe dá móveis exclusivos.
É o laço do **Homescapes / Royal Match**: jogar fases → construir/decorar → voltar às fases.

## Mecanismos (e de onde vêm)

### 1. Vidas — *Candy Crush, Royal Match*
- 5 vidas, 1 a cada **30 min**. Perder ou **sair** de uma fase gasta 1 vida.
- Sem vidas: assistir anúncio (+1, até 3/dia), encher com 30 gemas, ou **Vidas Infinitas 2h**.
- Vidas infinitas também vêm nos pacotes, o que aumenta o valor percebido sem custo de servidor.

### 2. Continuar com preço crescente — *Royal Match, Candy Crush*
- Bancada cheia → "+2 espaços": 1 vez por anúncio, depois **40 → 80 → 150 → 250 gemas**.
- Contador de 10 s + "Faltam só N clientes" (*quase venceu*): o momento de maior intenção de compra do jogo.
- Sem gemas suficientes: a **oferta de resgate** aparece ali mesmo (maior para quem já pagou).

### 3. Sequência do Chef — *Royal Match (Butler's Gift), Candy Crush (Winning Streak)*
- 1, 2 ou 3 vitórias seguidas dão reforços **grátis** no começo da fase (espaço extra, ímã, dica).
- Perder ou sair **zera** a sequência, e a tela de derrota avisa: "Se desistir, você perde a Sequência do Chef".
- É aversão à perda: faz o jogador pagar para continuar só para não perder o presente.

### 4. Fases difíceis — *Royal Match, Candy Crush*
- A cada 5 fases há uma "difícil" (x2 de recompensa); a cada 10, uma "muito difícil" (x3).
- O aviso aparece na tela antes da fase, então a dificuldade vira desafio e não frustração.
- Fase difícil é onde mais se compra "continuar".
- **Curva em dente de serra infinita** (depois da fase 30): a pressão sobe ao longo de cada bloco de 10 fases e a fase seguinte a cada pico é um alívio. Medido com bot aleatório em 300 fases: 0,63 → 0,45 → 0,38 → 0,24 → **0,19 (difícil)** → 0,50 (alívio) → 0,41 → 0,32 → 0,24 → **0,13 (muito difícil)**. A dificuldade também cresce devagar a cada 60 fases. Todas as fases são geradas com solução garantida (o gerador só aceita a fase se o bot inteligente vencer).

### 5. Tela antes da fase — *Royal Match, Candy Crush*
- Mostra número da fase, dificuldade, sequência ativa e quantas coroas a vitória vale.
- Um toque a mais que lembra o que está em jogo, sempre antes de gastar a vida.

### 6. Passe do Chef — *Royal Pass (Royal Match), Golden Pass (Candy Crush), Pass Royale (Clash Royale)*
- Temporada de **28 dias**, 30 níveis. Vitória = 1 coroa (x2 / x3 em fase difícil); 3 coroas = 1 nível.
- **Trilha grátis** para todos (engajamento) e **trilha dourada** por R$ 24,99, com móveis **exclusivos** do café (Jukebox, Fonte, Trono + Mesa Real), gemas e vidas infinitas.
- Quem compra tarde recebe **na hora** tudo o que já alcançou. É o maior impulso de compra a meio da temporada.
- Receita recorrente: a cada temporada há uma nova compra.

### 7. Funil de primeira compra — *Royal Match, Gardenscapes*
- **Oferta de Boas-vindas** (R$ 4,99, valor 900%, uma vez só, 48 h), depois de 2 partidas.
- **Escada de ofertas**: R$ 9,99 → 24,99 → 49,99, cada uma por 24 h, depois de comprar ou deixar a anterior expirar.
- No máximo 3 pop-ups automáticos por dia, para não irritar.

### 8. Cofrinho — *Candy Crush, Toon Blast*
- Cada cliente servido guarda 8 gemas, até 600. Quebrar custa R$ 14,99.
- O jogador vê o valor crescer **antes** de pagar, então a compra parece um resgate.

### 9. Café: a meta que gasta moedas — *Café Mania, Hay Day, Township*
- **Ampliar salão** 8×8 → 14×14 (moedas no começo e gemas no fim, com nível mínimo de Chef).
- **Vagas de fogão**: 3 de início; a 4ª e a 5ª custam moedas, as seguintes custam gemas.
- Móveis **premium** (gemas) dão mais **Beleza**, que traz mais clientes e mais gorjeta.
- **Caixa** acumula até 6 h longe do jogo: coletar x2 com anúncio; **Caixa Gigante** (24 h) por R$ 9,99, uma vez só.
- **Temas** (pacotes com valor de 400 a 450%) e **Caixa Misteriosa** com as chances visíveis (exigência do Google Play).
- **Fogões com tempo real**: acelerar custa gemas; a comida estraga se o jogador não voltar, o que gera hábito de retorno.

### 10. Anúncios — *Block Blast, Royal Kingdom (híbrido)*
- **Premiados** (só por escolha do jogador): continuar 1x, +1 vida, dobrar moedas, caixa x2, diário x2, 10 gemas grátis, VIP grátis, reforço grátis.
- **Intersticial**: nunca nas primeiras 24 h nem antes da 3ª partida; no máximo 1 a cada 45 s; nunca até 30 s depois de um premiado.
- **Sem banner**: rende pouco e polui a tela principal (Royal Match e Candy Crush não usam).
- **Sem Anúncios** (R$ 19,99, com 100 gemas de bônus) é oferecido depois de 8 intersticiais.

### 11. Retorno diário — *Candy Crush, Coin Master*
- Recompensa diária com 7 dias de sequência (pegar x2 com anúncio). Perder um dia zera a sequência.
- Fogões e caixa (tempo real) + Passe (prazo) fazem o jogador voltar várias vezes por dia.

## Moedas do jogo

- **Moedas** (moeda comum): ganhas jogando e no caixa do café; gastas em móveis, ampliações e reforços.
- **Gemas** (moeda premium): compradas; também vêm em pouca quantidade de presentes, do Passe e do Cofrinho. Gastas em continuar, vidas, itens premium e acelerar fogões.
- **Estrelas**: vêm das fases; chamam o cliente VIP.
- **Coroas**: vêm das fases; fazem o Passe subir.

## Retorno (notificações locais)
Comida pronta, comida quase estragando, vidas cheias, presente diário (22 h) e lembrete de 2 dias.
A permissão é pedida no **primeiro cozimento** (contexto claro), nunca na abertura. Alarmes inexatos: sem a permissão restrita `SCHEDULE_EXACT_ALARM`.

## Ética e regras da loja
- Chances da Caixa Misteriosa sempre visíveis.
- Botão "Restaurar compras".
- Sem preço escondido: preço local da loja no botão.
- Anúncio premiado é sempre opcional.

## Próximos passos
1. ~~Ligar AdMob + RevenueCat~~ feito (`src/monetization.js`); falta só pôr as chaves reais em `src/config.js`.
2. Levar `ECON` e `PRODUCTS` para o Firebase Remote Config e testar com A/B: preço do continuar, tempo de vida, valor do Boas-vindas.
3. Analytics: o funil `level_start → continue_prompt → iap_purchase`, além de `pass_view`, `pass_buy` e `streak_lost`, já é rastreado em `track()`.
