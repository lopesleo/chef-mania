# Chef Mania: direção de arte (checklist)

Regras gerais de direção de arte, adaptadas de um guia público (zenstory-ai/novel-to-game, art-direction-method), mais as nossas.

## Estilo único
- **Cartoon "sticker":** contorno marrom-escuro `#3b1f2b`, com espessura 3 nos móveis e 5 nos ícones e ingredientes.
- **Cor:** chapada com gradiente suave, mais um brilho branco oval no canto superior esquerdo.
- **Luz e sombra:** a luz vem de cima à esquerda. A sombra no chão é uma elipse preta com 22% de opacidade.
- **Isométrico 2:1** no café. O personagem, o móvel e o chão usam o mesmo ângulo de câmera: nunca usar uma figura de frente reduzida num mapa visto de cima.
- **Personagens chibi de corpo inteiro:** cabeça grande, corpo pequeno, mesma espessura de contorno dos móveis. Têm duas vistas (frente 3/4 e costas 3/4); as outras direções saem espelhando essas.
- **Paleta:** creme e madeira quentes para a interface e o café. Verde só para ação positiva (jogar, comprar, coletar), roxo só para premium e gemas, dourado só para moedas e ofertas.

## Interface
- **Nada de emoji como ícone.** Todo ícone é um sprite desenhado no estilo acima (pasta `ui_*`).
- **Painéis com cara de cardápio de café:** papel creme, borda de madeira e faixa de título laranja, em vez de cartão roxo de "app".
- **Café (tela principal):** no máximo 4 blocos fixos.
  1. Barra do topo: configurações, beleza, moedas e gemas.
  2. O café, com o centro livre.
  3. Uma oferta flutuante, só quando estiver ativa.
  4. Barra inferior ao alcance do polegar: Loja, Decorar, JOGAR, VIP, Diário.
- **Coisas que pertencem ao mundo ficam no mundo:** o caixa é um objeto em cima do balcão (com balão de moedas) e o fogão mostra o próprio balão. Elas não viram botão de interface.
- **Texto curto:** de 2 a 6 palavras no botão. Explicação vai para dentro do pop-up.

## Animação (o "suco")
- Cliente anda com passo de 3 quadros e balanço vertical, e senta na cadeira virado para a mesa.
- Móvel colocado: achata, estica e volta com um "pop" (Back.easeOut). Comprar solta um brilho.
- Moeda: sai num arco, quica e voa até o contador do topo, que dá um pulo.
- Troca de tela com fade rápido. Botões afundam ao serem tocados.

## Teste de qualidade
Qualquer captura de tela aleatória precisa parecer de um jogo pronto da loja. Se parecer um protótipo, não está pronto.
