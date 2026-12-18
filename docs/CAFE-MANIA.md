# Como o Café Mania funcionava e como vamos monetizar tudo

Fonte: a configuração histórica do jogo (`ripped/game-config.xml.txt`) e o catálogo de 640 itens do remake feito por fãs
(github.com/lucasoalvim-rgb/coffe-mania). Ambos foram lidos **só como referência de design**. Nenhum asset, arte, som ou nome
original será usado: toda a arte do nosso jogo é original.

## 1. O loop original
1. **Fogões:** você escolhe um prato, ele cozinha em tempo real e, quando fica pronto, vira porções no balcão. Se esquecer, estraga.
2. **Clientes** chegam numa frequência definida pela **popularidade** (5 a 105):
   - a tabela vai de 5 clientes/intervalo (pop. 5) até 25 (pop. 95);
   - cliente satisfeito: +0,1 de popularidade;
   - cliente insatisfeito (sem cadeira, mesa ou comida): **−0,3**. Ou seja, perder cliente dói 3× mais.
3. **Garçons** servem os clientes, e a quantidade é travada por nível (1 garçom no nível 1, 2 no 7, 3 no 15, … 7 no 47).
4. **XP e níveis:** cerca de 56 níveis com curva crescente. Cada nível dá moedas e libera receitas e itens.
5. **Gorjetas** sobem por faixa de nível (100 → 500).
6. **Visitantes especiais** (celebridades e críticos) pagam **3,5× moedas**, e o crítico dá XP extra.
7. **Conquistas:** pratos servidos, pratos únicos, vizinhos, presentes e moedas gastas.
8. **Social:** vizinhos temperam seus fogões, você visita cafés e dá presentes. Isso fica para a fase 2.

## 2. O que eles vendiam (e vamos vender)
| Categoria no original | Qtde | Como monetizamos |
|---|---|---|
| Decoração (201), decoração de parede (66) | muitos | Itens por moedas (dreno) e itens **premium por gemas** |
| Mesas (44), cadeiras (46) | muitos | Variações de skin, e as premium dão +Beleza |
| **Piso (55), papel de parede (48)** | muitos | **Pintura por azulejo**: cada um tem preço, então o café inteiro custa caro. Dreno de moedas enorme |
| **Fogões / aparelhos (16)** | poucos | **Fogões premium FUNCIONAIS**: o "Fogão Festivo" custava dinheiro real e cozinhava 10% mais rápido. É pay-to-progress disfarçado de decoração |
| **Itens funcionais (38)** | | Itens que **geram** coisas (a fonte de chocolate gerava corações). Os nossos vão gerar moedas ou Beleza por hora |
| Portas, área externa, tamanho da área | | **Expansões do café** (salão maior) por moedas + nível, ou na hora por gemas |
| Moto de entrega (6) | | Venda passiva extra (fase 2) |
| Música (6) | | Jukebox premium |
| **Caixas misteriosas** | 9 | Pagas com dinheiro (15/25/30 créditos, com "desconto" para 7/12/15) ou com muitas moedas (15k/50k/100k). Davam pacotes aleatórios de 3 itens. **Vamos mostrar as chances**, como a loja exige |
| Promoções contextuais | | Pop-ups "luxury stove box", "juice machine" e "coffee machine" para quem **não tem** o item, além de liquidações sazonais (Carnaval, Natal, Halloween, coleção Fantasia) |

## 3. Nosso jogo: o mapa completo de monetização
**Núcleo:** o puzzle Despensa, infinito. Rende moedas e estrelas, e tem a monetização do Pixel Flow: continuar ao perder, boosters, fail offer, rewarded e intersticial.

**Café (meta, estilo Café Mania), tudo vendável:**
1. **Móveis e decoração:** moedas (dreno) e premium por gemas, com mais Beleza.
2. **Piso e parede por azulejo:** pintar o café inteiro é caro, e a versão premium dá +Beleza.
3. **Fogões premium funcionais:** cozinham mais rápido e rendem +porções. Por gemas ou num pacote em R$.
4. **Itens que geram renda** (fonte, jukebox): produzem moedas ou popularidade por hora.
5. **Temas completos (skins do restaurante):** Praia, Japonês, Natal, Halloween, Festa Junina, Copa. Cada um traz piso, parede, móveis e uniforme. São pacotes de R$ 24,90 a R$ 99,90 e alguns ficam disponíveis só durante o evento (FOMO).
6. **Caixas misteriosas** com chances publicadas.
7. **Expansão do salão:** mais mesas significam mais clientes e mais renda.
8. **Acelerar o fogão e salvar comida estragando**, por gemas ou rewarded.
9. **Caixa registradora** que enche enquanto o jogador está fora, com limite de horas. O upgrade de capacidade é vendável.
10. **Garçons extras:** liberados por nível, ou contratados por gemas.
11. **Clientes VIP** (crítico, celebridade): pagam 3,5×, e um anúncio rewarded chama um VIP agora.
12. **Passe do Chef** sazonal: trilha grátis e premium, com itens exclusivos.
13. **Popularidade:** cai quando falta comida ou cadeira. Assim o jogador sempre precisa de mais fogão, mais mesa e mais comida.

## 4. Princípio
Tudo que deixa o café **mais bonito** também deixa ele **mais lucrativo** (Beleza → clientes → moedas). Assim, comprar skin não é só vaidade: é investimento. Esse é o motor de gasto recorrente do Café Mania.
