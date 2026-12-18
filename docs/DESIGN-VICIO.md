# Chef Mania — Design de Vício (o que faz jogar "só mais uma")

Complemento do `GDD.md`. Cada mecânica aqui tem **um gatilho psicológico**, **uma regra concreta** e, quando faz sentido,
**um ponto de monetização** associado.

---

## 0. O princípio
Vício em jogo casual nasce de 4 coisas:
1. **Ação gostosa por si só:** cada toque dá prazer.
2. **Tensão crescente com alívio:** o caos aperta, eu resolvo, sinto alívio e ganho recompensa.
3. **Quase-vitória:** perdi por pouco e sei exatamente o que faria diferente.
4. **Coisas inacabadas:** prato no fogão, barra quase cheia, sequência em andamento, café "quase" bonito.

O jogo precisa ter as quatro em **três escalas de tempo**: 3 segundos, 3 minutos e 3 dias.

---

## 1. ESCALA 3 SEGUNDOS: o toque (game feel)

### O toque perfeito
| Momento | Feedback (todos juntos) |
|---|---|
| Tocar no ingrediente | Ele "pula" 10% maior, faz um *pop* com tom aleatório e voa num arco (não em linha reta) até o prato em ~0,22 s |
| Camada encaixa | **Squash & stretch** no prato, som de "tum" grave, migalhas em partículas e o lanche balança como gelatina |
| Camada **certa na 1ª tentativa** | O som sobe um semitom a cada acerto seguido (escala musical). Depois de 5 acertos, vira uma melodia |
| Prato completo | 0,08 s de **congelamento**, **tremida** de 4 px, explosão de confete, moedas voando até o contador, cliente pulando feliz e um "DING!" de caixa registradora |
| Combo (2 ou mais pratos em menos de 3 s) | Texto crescente: "Bom!" → "Ótimo!" → "INCRÍVEL!" → "CHEF LENDÁRIO!". O fundo pulsa e a trilha ganha uma camada extra |
| Erro (bancada) | Som curto e neutro, nunca punitivo. A bancada pisca em amarelo, não em vermelho |

**Regra de ouro:** a ação deve parecer **mais poderosa do que é**. Os números de moedas sobem contando (tick-tick-tick), em vez de aparecer prontos.

### Lanche como troféu
O prato montado é **lindo e alto**. Um hambúrguer de 7 camadas balançando é satisfatório de olhar, e é por isso que o jogo é sobre **montar e empilhar**, não sobre clicar em botão. No fim da partida aparece o "**prato mais alto da partida**", um momento compartilhável para print e TikTok.

---

## 2. ESCALA 3 MINUTOS: a partida

### Curva de tensão (dentro de uma partida)
```
tensão
  ▲          ╱╲  RUSH!     ╱╲  RUSH!       ╱╲╱╲ caos final
  │    ╱╲  ╱    ╲    ╱╲  ╱    ╲     ╱╲  ╱
  │  ╱    ╲╱      ╲╱    ╲╱      ╲  ╱  ╲╱
  │╱  aquecimento    respiro        ╲╱
  └──────────────────────────────────────────► tempo (≈ 2–4 min)
```
- **0–20 s, aquecimento:** receitas de 2–3 camadas, esteira lenta, impossível perder. É a sensação de competência.
- **Ondas:** a cada ~45 s vem uma **Hora do Rush** de 15 s (clientes em dobro e moedas x2), seguida de 10 s de **respiro**. O alívio depois do aperto é o que vicia.
- **Escalada:** a esteira acelera 3% a cada 5 pratos, as receitas ganham camadas e entram ingredientes novos.
- **Duração-alvo de uma partida: 2 a 4 minutos.** É curta o bastante para "só mais uma" e longa o bastante para ter história.

### Quase-vitória fabricada (sem trapaça visível)
- O **recorde fica sempre visível** como uma linha-fantasma ("Seu recorde: 42 pratos"). Ao passar perto, ela brilha.
- **Dificuldade dinâmica invisível:**
  - Se o jogador perdeu as 3 últimas partidas cedo, a próxima vem 10% mais fácil.
  - Se está ganhando fácil, os picos ficam mais fortes.
  - O alvo é a média de perder **entre 85% e 110% do próprio recorde**, porque é aí que mora o "quase".
- Ao perder, a tela mostra o que faltava e o que teria resolvido: **"Faltou 1 🧀 para salvar a bancada!"** e **"Faltam 3 pratos para o seu recorde!"**.

### Tela de derrota = momento mais importante do jogo
```
   😱  BANCADA CHEIA!
   Você estava a 3 pratos do recorde!
   [▶ Continuar GRÁTIS]   ← rewarded (1× por partida)
   [💎 40 Continuar]      ← escala: 40 → 80 → 150
   [Oferta Resgate R$9,99] ← só aparece se faltar gema
   (5... 4... 3...)        ← contador real
   Desistir                ← aparece depois de 1,5 s, pequeno
```
**Continuar** limpa 3 itens da bancada e dá 5 s de calma. Assim o jogador sente o "renasci" e se envolve de novo.

### Recompensas variáveis dentro da partida
- **Cliente misterioso** (1 a cada ~20): cliente com chapéu "?". Ao ser servido, revela 💎, booster, peça de decoração ou moedas x5. A **recompensa imprevisível** é o gatilho mais forte de repetição.
- **Ingrediente dourado** na esteira (raro): vale moedas extras e brilha. Tocar nele é irresistível.

### Fim de partida que puxa a próxima
1. O resumo mostra: pratos, **prato mais alto**, moedas e a barra de **XP enchendo na sua frente**.
2. Se a barra ficou quase cheia: **"Faltam 30 XP para o nível 7 (destrava o Hambúrguer!)"**, com o botão gigante "JOGAR DE NOVO" em primeiro plano. É o gradiente de objetivo.
3. O "Voltar ao café" fica menor.

---

## 3. ESCALA 3 DIAS: o café e o retorno

### Coisas inacabadas (efeito Zeigarnik)
| Gancho | Regra |
|---|---|
| 🔥 **Fogões** | Pratos de 5 min, 30 min, 2 h e 8 h. Prontos, ficam no fogão por mais 50% do tempo de preparo e depois **estragam**. Notificação 30 min antes |
| 💰 **Caixa do café** | Enche em 4 h (depois 8 h, com upgrade). Cheio, para de render. A barra fica visível na tela inicial |
| 📣 **Fama** | Cai 5% por dia sem jogar. "Seus clientes sentiram sua falta!" |
| 🎯 **Pedidos do café** | 3 metas diárias ("sirva 30 hambúrgueres", "faça combo x5"). Completar as 3 dá um baú |
| 🔁 **Sequência diária** | Dias seguidos com prêmio crescente, e o dia 7 dá um item exclusivo. **Perdeu? "Recupere sua sequência"** por rewarded ou 💎, padrão observado na King |

### Progresso com "empurrãozinho"
- **Barra de nível começa pré-preenchida** em 20%. Começar a meta perto do fim aumenta a chance de terminar.
- **Coleção: "Livro de Receitas".** Cada prato tem 3 estrelas de maestria, e completar a coleção dá skin e título. Colecionar é um vício próprio.
- **Café "quase completo":** o próximo móvel aparece como **fantasma com preço** no lugar dele. O espaço vazio incomoda.
- **Investimento acumulado:** cada móvel comprado é "seu". Quanto mais você decora, mais difícil fica abandonar.

### Café vivo = recompensa visual contínua
- Os clientes entram, sentam, **comem com animação**, deixam corações e moedas na mesa, e você **toca para recolher**. É uma microrecompensa tátil ao abrir o app.
- Clientes especiais visitam o café: celebridade, crítico e turista. Eles pedem um prato específico e pagam muito.

---

## 4. Os primeiros 3 minutos (FTUE): onde se ganha ou perde o jogador

| Tempo | O que acontece | Objetivo |
|---|---|---|
| 0–5 s | Sem menu nem logo longo. Abre **direto na cozinha** com 1 cliente pedindo Torrada (2 camadas) e uma mão animada mostrando onde tocar | Diversão no 1º segundo |
| 5–40 s | Três clientes, receitas de 2–3 camadas, impossível perder. Combo automático no 3º prato e o primeiro "INCRÍVEL!" | Sentir-se bom |
| 40–60 s | Primeira Hora do Rush (fácil), moedas chovendo. A partida termina num "prato 15 — FIM DO TURNO!" (vitória, não derrota) | Pico de dopamina |
| 1–2 min | O café aparece pela 1ª vez, vazio e sujo: "Esse é o SEU café!". Ganha moedas para comprar a 1ª mesa e vê o 1º cliente entrar e pagar | Sentir posse |
| 2–3 min | Coloca o 1º prato no fogão (5 min) e é avisado: "volte em 5 min!". O botão "JOGAR" pulsa | Criar a primeira coisa inacabada |
| Partida 2 | Primeira derrota **planejada e por pouco**, com "continuar grátis" por anúncio. Ensina o rewarded num momento positivo | Normalizar o anúncio |
| Fim da partida 2 | **Oferta de boas-vindas R$ 4,99** | 1ª compra barata |
| Primeiras 24 h | Sem intersticial (padrão observado no Block Blast). Só rewarded e banner | Não espantar |

---

## 5. Calendário de recompensas (esquemas de reforço)

| Escala | Recompensa | Tipo |
|---|---|---|
| A cada toque | Som e partícula | Fixa e imediata |
| A cada prato | Moedas e gorjeta conforme a paciência | Variável pequena |
| A cada ~20 pratos | Cliente misterioso | **Variável e imprevisível** (o mais viciante) |
| A cada partida | XP, baú de marco (10/25/50 pratos) | Fixa por meta |
| A cada nível | Prato ou móvel novo | Desbloqueio |
| A cada dia | Sequência, metas diárias, giro diário | Hábito |
| A cada semana | Evento com ranking e passe | Competição e FOMO |

---

## 6. Social e competição (fase 2, mas planejada desde já)
- **Ranking semanal por liga** (bronze → diamante) de 30 jogadores parecidos com você. Subir e descer de liga gera FOMO toda semana.
- **Visitar cafés de amigos:** dar 1 "tempero" por dia, e ambos ganham.
- **Compartilhar o "prato mais alto"** como imagem pronta para stories.

---

## 7. Mapa de monetização sobre os gatilhos
| Gatilho emocional | Momento | Oferta |
|---|---|---|
| "Quase consegui!" | Derrota perto do recorde | Rewarded para continuar → 💎 → oferta de resgate |
| "Vai estragar!" | Fogão prestes a estragar | Salvar com rewarded ou 💎 |
| "Quero agora" | Fogão cozinhando 2 h | Acelerar com 💎 (rewarded se faltar menos de 30 min) |
| "Meu café está feio" | Fantasma do próximo móvel | Tema/skin com bônus de Beleza |
| "Não quero perder a sequência" | Sequência quebrada | Recuperar com rewarded ou 💎 |
| "Faltou pouco no evento" | Fim de evento | Pacote do evento |
| "Anúncio demais" | Após 8 intersticiais | Sem anúncios R$ 19,99 |
| "Eu mereço" | Depois de bater o recorde | Oferta "Comemoração" por tempo limitado |

---

## 8. Métricas para validar se está viciante
| Métrica | Alvo (hybrid-casual bom) |
|---|---|
| Retenção D1 | ≥ 40% |
| Retenção D7 | ≥ 15% |
| Partidas por sessão | ≥ 3 |
| Sessões por dia | ≥ 4 (fogões puxam) |
| Duração média da partida | 2–4 min |
| % que usa o "continuar" | ≥ 30% das derrotas |
| Conversão para a 1ª compra (D7) | ≥ 2% |

---

## 9. Linha vermelha (para não queimar o jogo nas lojas)
- Dificuldade dinâmica **sim**, derrota fraudada visível **não**. O jogador tem que sentir que errou.
- Contadores e escassez **reais**.
- Sem caixa paga aleatória sem mostrar as chances.
- Anúncio sempre com botão de fechar real.
