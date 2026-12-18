# Chef Mania — Como publicar na Play Store

O jogo já está pronto em código. Estes passos dependem de contas **suas** (não dá para fazer por você).

## 1. Contas (uma vez)
1. **Google Play Console**: taxa única de US$ 25. Crie o app "Chef Mania", pacote `com.chefmania.app`.
2. **AdMob**: crie o app Android e três unidades de anúncio: **Premiado**, **Intersticial** e **Banner** (adaptativo).
3. **RevenueCat** (grátis até US$ 2,5 mil/mês de receita): crie o projeto, ligue ao app da Play e copie a **chave pública Google** (`goog_...`).

## 2. Trocar as chaves de teste
- `src/config.js`: `ADMOB.APP_ID`, `REWARDED`, `INTERSTITIAL`, `BANNER`, `TESTING: false`, `REVENUECAT_GOOGLE_KEY`.
- `android/app/src/main/AndroidManifest.xml`: o mesmo `APPLICATION_ID` do AdMob.
- `public/privacy.html`: troque `[e-mail de suporte do desenvolvedor]` pelo seu e-mail de suporte e hospede a página (GitHub Pages, por exemplo). A URL vai na ficha da loja.
- Configure o **formulário de consentimento** (UMP) no AdMob: Privacidade e mensagens → GDPR + estados dos EUA. O jogo já abre o formulário sozinho.

## 3. Produtos no Play Console (Monetizar → Produtos no app)
ID na loja = `chefmania_` + id em minúsculas (ex.: `chefmania_gems100`). Lista completa em `src/economy.js` → `PRODUCTS`.
- **Não consumíveis** (compra única): `noads`, `cashcap`, `starter`, `ladder1`, `ladder2`, `ladder3`.
- **Consumíveis**: todos os outros (gemas, vidas infinitas, cofrinho, pacotes, passe).
- O preço exibido no jogo vem da loja (preço local); os valores em `economy.js` são só para o navegador.
- No RevenueCat, importe os produtos (Product catalog → Import).

## 4. Gerar o pacote assinado
```
npm run build
npx cap sync android
cd android
gradlew.bat bundleRelease
```
Antes, crie a chave de upload (guarde em lugar seguro, sem ela não dá para atualizar o app):
```
keytool -genkey -v -keystore chefmania-upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload
```
e crie `android/keystore.properties` (já está no .gitignore):
```
storeFile=../chefmania-upload.jks
storePassword=SUA_SENHA
keyAlias=upload
keyPassword=SUA_SENHA
```
A build já lê esse arquivo e assina sozinha. Sem ele, o `.aab` sai sem assinatura.
A cada atualização, suba só a `version` do `package.json` (1.0.0 → 1.0.1): o `versionCode` é calculado dela.
O pacote fica em `android/app/build/outputs/bundle/release/app-release.aab`.

## 5. Ficha da loja
- Ícone 512×512: `public/sprites/app_icon_512.png`.
- Imagem de destaque 1024×500: `store/feature_1024x500.png`.
- Capturas de tela (1080×1918, já prontas): `store/screen_1..6_*.png`.
- Classificação de conteúdo: questionário (jogo casual, sem violência; tem compras e anúncios).
- **Segurança dos dados**: coleta ID de publicidade (AdMob), histórico de compras (RevenueCat), sem dados pessoais. Criptografado em trânsito.
- Público-alvo: **13+** (com 12 ou menos o app entra nas regras de Famílias e os anúncios mudam).
- Declaração de **ID de publicidade**: sim, usado para anúncios.

## 6. Lançamento
1. Teste interno (até 100 testadores) → confira compras com contas de teste de licença.
2. Teste fechado com **12 testadores por 14 dias** (obrigatório para contas pessoais novas).
3. Produção, de preferência em lançamento gradual (20% → 100%).
