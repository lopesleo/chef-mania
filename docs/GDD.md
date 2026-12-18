# CHEF MANIA (nome provisório) — Documento de Ideia v2

> **Em uma frase:** você é o chef de um café que você mesmo monta e decora. Na cozinha, você **monta pratos camada por camada**
> numa linha de montagem frenética. Fora dela, o café continua funcionando sozinho, atendendo clientes e gerando moedas.
> Quanto melhor o café e maior o seu nível, mais pratos você destrava e mais difícil e lucrativa fica a cozinha.

Inspirações (mecânicas e modelo, nunca conteúdo):
- **Café Mania / Café World:** café isométrico, fogões com tempo real, comida que estraga, decoração, fama.
- **Jogos de "sort":** bancada de espera e ordem certa. É o gênero de puzzle que mais fatura hoje.
- **Overcooked:** pedidos simultâneos, paciência do cliente, caos controlado.
- **Block Blast:** partida infinita de recorde e monetização agressiva por anúncios.

---

## 1. Pilares
1. **Montar comida é gostoso.** Ver o hambúrguer subir camada por camada, com som, pulo e brilho, tem que ser satisfatório mesmo sem prêmio.
2. **Decisão rápida a cada toque.** Para qual prato vai? Guardo ou espero? Qual cliente atendo primeiro?
3. **Dois loops que se alimentam:** a cozinha (ativa) gera progresso para o café, e o café (idle) gera recursos para a cozinha.
4. **Sempre existe um motivo para voltar:** a comida estraga, o caixa enche, o evento acaba.
5. **Monetização em todos os pontos de emoção:** perdi, quase bati o recorde, a comida vai estragar, quero o café mais bonito.

---

## 2. Núcleo: LINHA DE MONTAGEM (a partida)

### Tela
```
  [cliente 😊 ▓▓▓▓░]   [cliente 😐 ▓▓░░░]   [cliente 😠 ▓░░░░]     ← paciência (Overcooked)
   pedido: 🍔            pedido: 🥪            pedido: 🍔
   ┌──────┐             ┌──────┐             ┌──────┐
   │      │ ← próxima:🧀 │      │ ← próx:🥬    │ 🧀   │ ← próx:🍞
   │ 🥩   │             │ 🍞   │             │ 🥩   │
   │ 🍞   │             └──────┘             │ 🍞   │
   └──────┘  PRATO 1     PRATO 2              └──────┘  PRATO 3

   BANCADA  [🍅] [🥬] [  ] [  ] [  ]        ← espera (sort)
   ──► [🧀] [🍞] [🍅] [🥩] [🧀] ──►        ← esteira de ingredientes
   [🗑 Lixeira 3]  [❄ Congelar]  [➕ Slot]  [🤖 Ajudante]          ← boosters
```

### Regras
- Os ingredientes passam numa **esteira**. **Tocar** num ingrediente manda ele **sozinho** para o prato que precisa dele **como próxima camada**: a **ordem da receita importa**, de baixo para cima (pão, carne, queijo, alface, pão).
- Se nenhum prato precisa dele agora, ele vai para a **bancada** (5 slots). Quando algum prato passar a precisar, ele pula da bancada sozinho.
- Se um ingrediente chega ao fim da esteira sem ser tocado, cai na bancada.
- **Prato completo:** o cliente pega, paga, dá gorjeta conforme a paciência e um novo cliente entra.
- **Paciência (Overcooked):** se o tempo do cliente acaba, ele vai embora bravo e você perde 1 ⭐ de reputação da partida. Com 3 perdidas a partida acaba.
- **Bancada cheia = fim de partida.** É o momento do "quase", onde entra a oferta de reviver.

### Por que é viciante
- **Microdecisão a cada toque:** guardar na bancada agora ou esperar o ingrediente certo voltar?
- **Combos:** servir pratos seguidos em sequência rápida multiplica as moedas. Uma "receita perfeita", sem usar a bancada, vale bônus.
- **Infinito:** a esteira acelera, as receitas ficam mais longas (de 3 até 7 camadas), entram mais tipos de ingrediente e chegam clientes impacientes. O objetivo é bater o recorde.
- **Ingredientes especiais:**
  - 🌟 **Coringa:** serve como qualquer camada.
  - 🔥 **Pimenta:** completa a próxima camada de todos os pratos.
  - 💩 **Estragado:** ocupa espaço na bancada até ir para a lixeira.
- **Pedidos especiais:**
  - "**Sem cebola!**": o pedido tem restrição, e mandar cebola para esse prato o estraga.
  - **Crítico VIP:** paciência curta, mas dá muita **Fama** para o café.
- **Hora do Rush:** a cada X pratos, uma onda de 3 clientes VIP com moedas em dobro.

### Ganhos da partida
🪙 moedas, ⭐ XP de chef e 📣 **Fama** (aumenta os clientes do café). Também dá chance de 💎 em baús de marco: 10, 25 e 50 pratos.

---

## 3. Meta: O CAFÉ (Café Mania)

### Visual
O café é **isométrico**, com piso, paredes, balcões, fogões, mesas e decoração. Os clientes entram pela porta, sentam, comem, pagam e saem. Ele fica vivo na tela inicial.

### O café roda sozinho (idle)
- **Fogões (Café Mania):** você escolhe um prato do cardápio para cozinhar, e ele fica pronto em tempo real (5 min, 30 min, 2 h, 8 h). Pronto, vira **porções no balcão**. **Se você não buscar a tempo, ESTRAGA.** Esse é o gancho de retorno clássico.
- **Clientes do café** chegam numa frequência definida por:
  - ⭐ **Beleza**: soma da decoração e da skin.
  - 📣 **Fama**: vem das partidas e dos clientes satisfeitos.
  - 🪑 **Lugares**: mesas e cadeiras.

  Cada cliente consome 1 porção e paga.
- Os clientes que encontram o balcão vazio vão embora, e a Fama cai. Isso obriga a manter os fogões cozinhando.
- **Caixa registradora:** as moedas acumulam até um limite (por exemplo, 8 h de renda). Cheio, para de render. Faz o jogador voltar.
- **Garçons:** contratados com moedas ou como amigos convidados. Aumentam quantos clientes são atendidos por minuto.

### Como os dois loops se alimentam
```
COZINHA (partida)  ──► XP de chef ──► destrava PRATOS novos (cardápio do café e receitas da cozinha)
                   ──► Fama ────────► mais clientes no café
                   ──► moedas ──────► móveis, fogões, expansão

CAFÉ (idle)        ──► moedas ──────► boosters e upgrades da cozinha (bancada +1, esteira mais lenta etc.)
                   ──► Beleza alta ─► cozinha com clientes pagando mais (gorjeta base maior)
```

### Pratos e níveis
| Nível do chef | Prato destravado | Camadas | Valor | Tempo no fogão |
|---|---|---|---|---|
| 1 | Torrada | 2–3 | baixo | 5 min |
| 3 | Sanduíche | 4 | ↑ | 30 min |
| 6 | Hambúrguer | 5 | ↑↑ | 1 h |
| 10 | Pizza | 5 + molho | ↑↑ | 2 h |
| 15 | Taco | 5 | ↑↑↑ | 4 h |
| 20 | Sushi | 6 | ↑↑↑ | 8 h |
| 25+ | Pratos de evento e temáticos | 6–7 | ↑↑↑↑ | — |

Um prato destravado **entra na esteira da cozinha**, e a partida fica mais rica e mais difícil. O nível do chef é **infinito**: a cada nível vem um baú, e a cada 5 níveis um prato ou móvel novo.

---

## 4. Monetização (modelo Block Blast + funil de compras)

### Anúncios (agressivo, no estilo Block Blast)
| Formato | Onde | Regra |
|---|---|---|
| **Intersticial** | Ao fim de cada partida, a partir da 3ª | Intervalo mínimo de ~30–45 s. Some com "Sem anúncios" |
| **Banner** | Rodapé do café e rodapé da partida | Sempre visível. Some com "Sem anúncios" |
| **Rewarded: reviver** | Bancada cheia ou 3 clientes perdidos | 1× por partida grátis por anúncio. Depois, gemas em valor crescente |
| **Rewarded: utilidades** | x2 moedas no fim, acelerar fogão, salvar comida estragando, clientes em dobro no café por 10 min, giro diário, booster grátis, gemas grátis na loja | Sempre opcional |

**O que os APKs dos concorrentes mostraram** (detalhes em `docs/competitors.md`):
- **Block Blast:**
  - Usa AppLovin MAX como mediação principal (17 adaptadores), com LevelPlay e AdMob também presentes.
  - Os quatro formatos aparecem: intersticial, rewarded, banner e app open.
  - **Não mostra intersticial para usuário novo nem logo depois de um rewarded.**
  - O lucro vem de otimização fina: eCPM por país e piso de preço conforme a idade do usuário (24 h, 7 d, 31 d), com centenas de variantes A/B via Firebase Remote Config.
- **Pixel Flow:**
  - Também usa MAX.
  - A tela de derrota é o centro da monetização: continuar por rewarded, por rewarded "com desconto", de graça, ou pela fail offer paga.
  - Os produtos são versionados (`noads_v1..v5`, `bundle_failoffer1/2`, oferta "1+1" com uns 17 preços), o que permite testar preço por A/B.
  - A dificuldade é dinâmica e controlada por remote config.
- **Farm Heroes (King) e Gardenscapes:** quase só IAP (jogadas extras, escada de ofertas, oferta ao perder, cofrinho, passe). A King tem a oferta de "pagar para recuperar a sequência".

→ **Decisões que vamos copiar:**
- Mediação **MAX com bidding**. Como não há plugin Capacitor oficial, começamos pela mediação AdMob e migramos depois.
- **Sem intersticial nas primeiras 24 h** e com intervalo após rewarded.
- IDs de produto versionados.
- Remote config para anúncios, ofertas e dificuldade desde o primeiro dia.
- **"Pagar ou assistir para recuperar a sequência"** (de vitórias e da recompensa diária).

**Sem sistema de vidas.** Assim como no Block Blast, jogar é ilimitado, o que maximiza as impressões de anúncio. A compra vem de conveniência, poder e vaidade.

### Compras (funil "comprar barato → virar consumidor")
1. **Oferta de boas-vindas, R$ 4,99** (após a 2ª partida, 48 h): gemas, moedas, boosters e um **móvel exclusivo**.
2. **Escada de ofertas** após a 1ª compra: R$ 9,99 → R$ 24,99 → R$ 49,99, cada uma por 24 h.
3. **Oferta de resgate** quando a bancada lota sem gemas suficientes: reviver + pacote. É o momento de maior conversão (no Pixel Flow, essa oferta responde por ~33% das compras).
4. **"Salve sua comida!"**: quando o prato vai estragar, salvar custa 💎, e se faltar gema aparece um pacote.
5. **Cofrinho:** junta 💎 conforme você serve e quebra por R$ 14,99.
6. **Sem anúncios** R$ 19,99 (mantém os rewarded, que são opcionais).
7. **Passe do Chef** semanal: trilha grátis e premium (R$ 24,99), com skin de chef, móveis e boosters.
8. **SKINS E TEMAS DO CAFÉ** (o carro-chefe de compras):
   - **Temas completos** de R$ 24,99 a R$ 99,90: Praia, Japonês, Natal, Halloween, Festa Junina, Copa. Trocam piso, parede, mesas, letreiro e uniforme.
   - O tema dá **bônus de Beleza**, o que traz mais clientes e mais moedas. Não é só visual: tem retorno.
   - Itens premium avulsos por 💎 (fonte, piano, aquário, letreiro neon).
   - **Skins da cozinha:** esteira, pratos, chef e efeitos de servir.
9. **Expansão do café** (aumentar o salão) por moedas ou, mais rápido, por 💎.

### Moedas
| | Ganha | Gasta |
|---|---|---|
| 🪙 Moedas | Partidas, café idle, baús | Móveis, fogões, ingredientes do fogão, garçons, expansão |
| 💎 Gemas | Compras, cofrinho, marcos, passe, pouco grátis | Reviver, acelerar, salvar comida, itens e temas premium |
| ⭐ XP de chef | Partidas e café | Destrava pratos e itens |
| 📣 Fama | Partidas e clientes satisfeitos | Aumenta os clientes do café (cai com balcão vazio) |

---

## 5. Retenção
- **Fogões com tempo real e comida que estraga:** dá um motivo para voltar em 5 min, 30 min, 2 h e 8 h.
- **Caixa do café enche:** volte para recolher.
- **Recompensa diária em sequência** e giro diário com rewarded.
- **Eventos de fim de semana:** Rush com ranking e prato temático exclusivo.
- **Notificações:** "Seu hambúrguer está pronto!", "A comida vai estragar em 30 min!", "Seu caixa está cheio!".
- **Social (fase 2):** visitar cafés de amigos, dar "tempero" (bônus) e contratar amigos como garçons, como no Café Mania original.

---

## 6. Sessão típica
1. Abre o jogo e cai no café vivo. Recolhe o caixa, serve o fogão pronto e começa outro prato (cerca de 30 s).
2. Joga 2 a 4 partidas na cozinha, com intersticial entre elas (3 a 8 min).
3. Gasta as moedas num móvel novo, vê o café mais bonito e a Fama subir.
4. Sai com fogões cozinhando, e a notificação traz o jogador de volta.

---

## 7. Escopo
- **MVP (para testar se é divertido):**
  - Cozinha completa: esteira, 3 pratos, bancada, paciência, combos e 5 receitas.
  - Café simples com fogões e tempo real, balcão, clientes idle e 10 móveis.
  - Toda a camada de anúncio e compra simulada.
- **Fase 2:** café isométrico completo, temas e skins, passe, eventos, garçons e expansão.
- **Fase 3:** social, ranking e remote config com testes A/B.

## 8. Cuidados para não ser removido das lojas
- Não exibir botão falso nem anúncio disfarçado.
- Contadores de oferta reais.
- Botão "Restaurar compras".
- Nenhuma caixa paga com prêmio aleatório sem mostrar as chances.
- Consentimento de anúncios (UMP/GDPR).

## Fontes da pesquisa
- Café Mania (Vostu): https://pt.wikipedia.org/wiki/Caf%C3%A9_Mania · http://rata-zana.blogspot.com/2010/10/cafe-mania-orkut-app-dicas-cheats.html
- Café World (Zynga): https://en.wikipedia.org/wiki/Caf%C3%A9_World · https://www.gameyum.com/other-food-games/52670-cafe-world-review-and-beginners-guide-to-cooking-dishes-and-making-money/
- Cooking Fever / Cooking Diary (decoração e monetização): https://blog.incymo.ai/?p=822
- Pixel Flow (fail offer): https://appmagic.rocks/blog/fail-offers
- Block Blast (modelo de anúncios): https://www.applixir.com/blog/the-block-blast-playbook-what-127m-in-ad-revenue-actually-bought/
