# Pesquisa de concorrentes: como monetizam (estudo técnico)

> Data: 2026-12-02. Método: instalação **gratuita** pela Play Store no Google Play Games Developer Emulator, `adb pull` dos APKs (base + splits) e análise estática: manifest via `aapt`, tabela de strings/classes dos `classes*.dex`, strings de libs nativas, `global-metadata.dat` (Unity IL2CPP), bundles Hermes (React Native) e assets JSON.
> Só registramos **quais SDKs e configurações** eles usam. Nenhum código ou asset foi copiado para o projeto.
>
> **Legenda:** **[O]** = observado diretamente no APK. **[I]** = inferido a partir de evidência indireta (nome de classe ou string, ausência de algo etc.).

## Escopo e limitações

| Alvo pedido | Resultado |
|---|---|
| Block Blast (`com.block.juggle`) | ✅ Analisado (v11.1.2) |
| Candy Crush Saga (`com.king.candycrushsaga`) | ❌ Não aparece no catálogo da Play Store do emulador de PC. **Substituído por Farm Heroes Saga** (`com.king.farmheroessaga`, v7.12.13), também da King e com a mesma plataforma interna. |
| Royal Match (`com.dreamgames.royalmatch`) | ❌ Também não aparece no catálogo do emulador. **Substituído por Gardenscapes** (`com.playrix.gardenscapes`, v10.1.0), que serve de contraponto "quase só IAP". |
| Pixel Flow (`com.loomgames.pixelflow`, id confirmado) | ✅ Analisado (v0.39.2) |

Outras limitações:
- A análise é estática. Não jogamos para ver anúncios na prática, então frequência e momento reais vêm de nomes de config e código, não de observação em tempo de execução.
- O JS principal do Block Blast é criptografado (cabeçalho `HEK:`). Por isso os IDs de produto IAP dele não ficaram visíveis.
- King e Playrix buscam o catálogo de IAP no servidor. Não existem IDs de produto fixos no APK.

---

## 1. Block Blast! — HungryStudio (v11.1.2, 1 bi+ downloads, "Contém anúncios · Compras no app")

| Item | Detalhe |
|---|---|
| Engine | **[O]** Cocos Creator 2.x (cocos2d-x JSB, `libcocos2djs.so`) para o jogo. **[O]** React Native + Hermes (`assets/RNBundles/ad.bundle`, `ua.bundle`, `base.bundle`) para **toda a camada de anúncios e UA**. **[O]** O JS do jogo é criptografado (`HEK:`), e há proteção NetEase (`libnesec.so`). |
| Mediação | **[O]** **AppLovin MAX** (SDK ~13.3.1, string observada) como principal. **[O]** **ironSource/LevelPlay** também está embarcado, com adapters AdMob, AppLovin, APS, Facebook, Fyber, UnityAds e Vungle. **[O]** Há um módulo próprio de multi-mediação (`rct_multi_sdk/MultiSdk.ts`, `GlobalAdLoadDispatcher.ts`, `AdmobMedShowUtils.ts`, string `ad_source_ironsource`). **[I]** Eles carregam em mais de uma mediação e exibem o anúncio de maior eCPM. |
| Adapters MAX [O] | AppLovin, Google (AdMob), Google Ad Manager, Meta (Facebook), Unity Ads, Vungle/Liftoff, InMobi, Inneractive/DT Fyber, Moloco, Pangle (ByteDance), Bigo Ads, PubMatic, Amazon (APS). Também há adapters **customizados**: `ALHungryAdsMediationAdapter`, `HungryExchangeMediationAdapter`, `IteraxAdsMediationAdapter`, `MDBigoAdsMediationAdapter`. **[I]** Isso indica uma exchange própria ("Hungry Exchange", pacote `com.hs.adx`) plugada no MAX como rede custom. |
| Outros SDKs de ads [O] | Digital Turbine Ignite, SafeDK (AppLovin), OMID (IAB Open Measurement). |
| Formatos [O] | **Interstitial** (chamado de "Insert" no código), **Rewarded**, **Banner** (normal e "extra banner", com refresh controlado pelo servidor: `normal_banner_refresh_time`, `getDefaultBannerRefreshSecondsByServer`) e **App Open** (`is_open_ad_show_count`). |
| Placements/regras [O] (nomes de arquivo/variável) | `RewardReviveMissCountTracker`, `getReviveClickRateThreshold` (rewarded para **reviver** após perder). `KEY_..._INSERT_MIN_GAME_END_NUM_DEFAULT` (interstitial só depois de N fins de partida). `LowMaturityInsertBlockHelper` e `Fsw502InstallDayShowInterceptHelper` (**bloqueiam interstitial para usuários novos** ou no dia da instalação). `RewardShowGateInsertBlockHelper` (bloqueia interstitial perto de um rewarded). `AdExemptionQuotaTracker`. `DailyChannelShowTracker`/`DayShowCountUtil` (caps diários). `InterShowNetworkDiversityManager` (variar a rede exibida). `LoadIntervalTracker`. |
| Otimização de eCPM [O] | `assets/ecpmconfig/ecpm_config_<país>.json`: 23 arquivos por país (BR, US, JP...) com **multiplicadores de valor por número de impressões** para `is` (interstitial) e `rv` (rewarded), em 4 grupos de usuário (`bx5722..bx5725`). Exemplo BR: rewarded vale 1.4× na 1ª view e cai até 0.5× depois de 100. `assets/corridormapconfig/*.json`: **floors de preço por ad unit MAX**, por país e **idade do usuário** (`in_24h`, `24_168h`, `168_744h`, `out_744h`), com condições `abtest` (ex.: `fs72008`, `rv72008`) e `adwaynum`. |
| A/B testing de ads [O] | Centenas de variantes versionadas no bundle RN: `AECorridorSetterBy1000…2051`, `InsertLoaderBy10xx`, `RewardLoaderBy10xx`, `AlgorithmBy1000…2027`, `*ShowStrategy` (prioridade por eCPM, retenção, frequência). Tem também um serviço de decisão remota (`AlgoHub`, `HubShowDecisionRequester`). **[I]** Cada grupo de teste recebe uma combinação de loader, floor e estratégia de exibição diferente. |
| IAP / Billing | **[O]** Google Play Billing **9.1.0** (meta-data `com.google.android.play.billingclient.version`). **[O]** Strings `noad1`, `noad2`, `NoAds`, `vip`, e `SubscriptionPurchaseValidationResultListener` do AppsFlyer (validação de compra). **[I]** Há um produto "remover anúncios" (possivelmente `noad1`/`noad2`) e talvez assinatura VIP. IDs reais não foram confirmados porque o JS é criptografado. |
| Analytics / atribuição | **[O]** AppsFlyer (com validação de compras), Firebase Analytics, **Firebase Remote Config + A/B Testing (abt)**, Firebase Messaging, **ThinkingData** (analytics de eventos), `hsdata` (pipeline próprio), TikTok App Events, Facebook SDK, Bugsnag (crashes), DoraemonKit (debug). |
| Consentimento | **[O]** Usercentrics (CMP, TCF/GPP) + Google UMP. |

**Resumo:** monetização **ad-first** com IAP secundário. O diferencial não é o formato do anúncio. É uma camada própria de otimização de **floors e eCPM por país, idade do usuário e contagem de impressões**, com muito A/B testing. Usuários novos são protegidos de interstitial.

---

## 2. Pixel Flow! — Loom Games / Scopely (v0.39.2, 10 mi+ downloads, "Contém anúncios · Compras no app")

| Item | Detalhe |
|---|---|
| Engine | **[O]** Unity 6 (metadata IL2CPP v39, `libil2cpp.so`, `libunity.so`), framework interno "Crescive.*", backend **Nakama** (Heroic Labs) e **Satori** (LiveOps/A-B da Heroic Labs). Publicação com Scopely ("Playgami"/`Scopely.Sdk.*`). |
| Mediação | **[O]** **AppLovin MAX** (SDK ~13.6.4, `MaxSdk.Scripts.dll`) como principal. **[O]** ironSource SDK + classes LevelPlay estão presentes, e existe `IronSourceMediationAdapter` no MAX. **[I]** O ironSource entra como rede dentro do MAX. O plugin Unity do Google Mobile Ads + UMP também está presente. |
| Adapters MAX [O] | AppLovin, Google (AdMob), Google Ad Manager, Meta, Unity Ads, Vungle/Liftoff, InMobi, Inneractive/DT Fyber, Moloco, Pangle, **Mintegral**, **BidMachine**, IronSource, **Verve** (PubNative), **Nefta** (+ `NeftaCustomAdapter.dll`). O BidMachine traz redes extras (GAM, Smaato, myTarget, Yandex, HyprMX, Tapjoy, Chartboost: só referências pequenas). |
| Formatos [O] | Interstitial, Rewarded, Banner (`banner_configuration`, `weaver_banner_settings`), Rewarded Interstitial (`BuildRewardedInterstitialAdClient`, vindo do plugin Google). **Offerwall** (`Crescive.Offerwall.dll`). |
| Placements/regras [O] | Assemblies dedicados: `Loom.LevelFailRvContinue`, `Loom.LevelFailDiscountedRvContinue` (continue com **rewarded "com desconto"**), `Loom.LevelFailFreeContinue`, `Loom.LevelFailContinueButtons`, `Loom.LevelFailOfferBundleDisplay` (oferta paga na tela de derrota), `Crescive.Interstitials`, `Crescive.RewardedVideos`. Nomes de regra: `InterstitialMaxLevel`, `RewardedMinLevel`, `RewardedMaxLevel`, `InterstitialTimeConditions`, `CheckAfterInterstitialCooldown`, `CheckAfterRewardedCooldown` (cooldown de interstitial depois de um rewarded), `InterAdsEnabled`, `RewardedAdsEnabled`, `InterstitialCountTracker`. Chaves de config: `interstitial_configuration`, `rewarded_configuration`, `rewarded_video_settings_json`, `ad_demand_config`, `ego_rv_count`, `ego_discounted_rv_count`, `chain_rv_*` (rewarded dentro da oferta em cadeia). |
| IAP / Billing | **[O]** Play Billing **9.0.0**. **[O]** IDs de produto (strings do metadata): `pixelflow_noads`, `pixelflow_noads_v2…v5_1`, `pixelflow_bundle_noads1_1…v5` (no-ads em pacote), `pixelflow_bundle_failoffer1_1`, `pixelflow_bundle_failoffer2_1` (**fail offer**), `pixelflow_offer_1_plus_1_<preço>` (1+1 em vários níveis de preço: 1, 2, 4, 6, 7, 9, 12, 14, 19, 24, 39, 49, 59, 69, 74, 79, 99), `pixelflow_bundle_shop1_1…shop5_v1`, `pixelflow_gold1k_1 / 5k / 10k / 25k / 50k / 100k_1` (moeda), `pixelflow_battle_pass_golden_ticket_1`. **[I]** O sufixo `_vN` indica versões de preço ou conteúdo testadas (A/B). |
| Features de monetização [O] (assemblies) | `Loom.ClaimableNoAds`, `Loom.BattlePass`, `Loom.ChainOffer`, `Loom.OnePlusOneOffer`, `Crescive.LiveOffers.*` (Scheduler, Sequencer, TimeInterval), `Crescive.InGameOffer`, `Crescive.Shop`, `Loom.DailyBonus`, `Loom.Streaks`, `Loom.WelcomeBack`, `Loom.SuperSlot`, `Loom.MilestoneRewards`, `Loom.LiveTournament`, `Loom.Race`, `Loom.TeamEvent`, `Loom.LavaQuest`, `Loom.EndgameLeague`, `Loom.LevelEase` + `LevelEaseRemoteAPS` (**dificuldade dinâmica controlada remotamente**), `Loom.StoreRating`. Asset bundles locais: `offer_1_plus_1_fail_offer`, `offer_chain_*`, `daily_bonus_*`. |
| Analytics / atribuição / remote config | **[O]** **Adjust** (atribuição, `AdjustInterstitialEventsSender`/`AdjustRewardedEventsSender` para receita de ads), **Firebase Analytics + Remote Config + A/B (abt) + Crashlytics**, Satori, Scopely Analytics/RemoteConfig/**RuleEngine**, Facebook SDK, TikTok (inclui `com.tiktok.iap`), Helpshift (suporte), Google Play Review (in-app review). Payload de receita de ads observado: `placement_name`, `network_name`, `revenue`, `revenue_precision`, `is_bidding`, `waterfall`. |
| Consentimento | **[O]** Google UMP. |

**Resumo:** monetização **híbrida, puxada por IAP**. A derrota no nível é o grande momento de monetização, com 4 variações de continue: rewarded, rewarded com desconto, grátis e oferta paga (fail offer). Tem escada de ofertas (1+1 com ~17 preços, chain offer), no-ads com várias versões e passe. Ads via MAX com muitas redes em bidding.

---

## 3. Farm Heroes Saga — King (v7.12.13, 100 mi+ downloads, "Contém anúncios · Compras no app") — substituto do Candy Crush

| Item | Detalhe |
|---|---|
| Engine | **[O]** Engine C++ proprietária da King (`libfarmheroessaga.so`), com SDK interno `com.king.usdk` / `com.king.core` / `com.king.store`. |
| Mediação / ad SDKs | **[O]** **Nenhum SDK de mediação de terceiros** no APK (sem MAX, LevelPlay, Unity Ads ou Vungle; só 5 classes de `gms.ads`, vindas do Play Services). Strings `APPLOVIN_MAX` e `IRONSOURCE` aparecem só dentro do enum de receita de ads do AppsFlyer. **[O]** Strings nativas: `FARM_KING_ADS`, `StritzAdsConfiguration`, `StritzAdsRewardedPortal`, `StritzInterstitialAds`, `StritzNoInterstitialAdsOffer`, `CandycrushAdsInterstitials`. **[I]** Os anúncios usam um sistema próprio da King, com demanda servida pelo backend deles. |
| Formatos [O] | Rewarded (`ads_rewarded_portal`, `FSMActionWatchAd`, `button_watch_ad`, `fhs.buy_booster_dialog.watch_ad_button_pressed`: assistir anúncio em vez de comprar booster), Interstitial (`ads_interstitials`, `send_lives_interstitial`), **oferta para remover interstitials** (`StritzNoInterstitialAdsOffer`). Tracking: `trackAppAdPlacementAppeared`, `...IncentiveAwarded`, `...NotFilled`. |
| IAP / Billing | **[O]** Play Billing **8.3.0**. **[O]** Catálogo vem do servidor (`product_group_id`, `product_placement`). Não há SKUs fixos. **[O]** Pontos de venda observados: `fhs.egp_offer.*` (**EGP = end-game purchase**: comprar jogadas extras ao perder), `fhs.buy_booster_dialog.products`, `fhs.booster_wheel.purchase`, `fhs.daily_login_v2.streak_recovery_dialog.product_price` (**pagar para recuperar streak**), `fhs.farm_pass.main_dialog.premium_catalog_product_id` (**passe premium**), `fhs.companions_purchase_beans`. |
| Analytics / CRM | **[O]** AppsFlyer, Firebase Analytics + Messaging (sem Remote Config Firebase), **Braze** (CRM, push, in-app messages, content cards), Facebook SDK, Ada (chat de suporte). **[I]** Remote config e A/B rodam no backend próprio da King. |

**Resumo:** IAP primeiro. O EGP (comprar jogadas ao perder) é o produto central. Rewarded entra como alternativa a comprar booster, e existe oferta paga para remover interstitials. Tudo isso roda em tecnologia própria, o que não é replicável por um estúdio pequeno.

---

## 4. Gardenscapes — Playrix (v10.1.0, 500 mi+ downloads, só "Compras no app") — substituto do Royal Match

| Item | Detalhe |
|---|---|
| Engine | **[O]** Engine C++ própria (`libgame.so`, `com.playrix.engine`), áudio FMOD, Sentry (crashes). |
| Ad SDKs | **[O]** **Unity Ads** (SDK completo, via `UnityAdsWrapper` nativo) + Chartboost (referências mínimas) + OMID. Sem mediação. **[O]** Flags `IronSourceEnabled`, `Analytics.UnityAds.Enabled`. **[O]** A página da loja **não declara anúncios**. **[I]** O rewarded deve estar desligado ou restrito por segmento/região, ou ser usado só em cross-promo (`VideoAd_CrossPromo*`). |
| Formatos/regras [O] | Rewarded apenas: `VideoAd_RewardedVideoStartLevel` (**nível mínimo para liberar rewarded**), `VideoAd_DaySequence`, `VideoAd_JackpotNextTime`, `VideoAd_LastRewardedVideoBlockTimestamp`. |
| IAP / Billing | **[O]** Play Billing **8.0.0**. Catálogo dinâmico. **[O]** Ofertas observadas: `SeasonPass_*` e `GOLD_PASS_REWARD` (passe), `LadderOffer_` / `ladder_offer_analytics` (**escada de ofertas**), `bank_offer_purchased` (**cofrinho/banco**), `trigger_offer_lost_lvl_N_M[_pay_K]` (**oferta disparada ao perder o nível N**, com variante para pagante), `cards_pack_`. |
| Analytics / A-B | **[O]** **A/B próprio** (`ABTestManager`, `ABTestCheckInterval`, `ABTestCheckOnEachLaunch`, `ABTestVariablesComponent`, A/B por clã), **Amplitude**, AppsFlyer, Firebase Analytics + Messaging, Facebook SDK, Helpshift, Sentry. |
| Consentimento | **[O]** Usercentrics. |

**Resumo:** quase 100% IAP. Usa escada de ofertas, oferta acionada pela derrota, banco e passe, com A/B próprio e Amplitude. Ads são mínimos ou estão desligados.

---

## 5. Comparação rápida

| | Block Blast | Pixel Flow | Farm Heroes (King) | Gardenscapes |
|---|---|---|---|---|
| Modelo | Ads-first | Híbrido (IAP > ads) | IAP-first + ads próprios | IAP quase puro |
| Mediação | MAX + LevelPlay + AdMob (multi) + exchange própria | MAX (+ironSource como rede) | Própria (sem SDK de terceiros) | Nenhuma (Unity Ads direto) |
| Rewarded no fail/continue | Sim (revive) | Sim (+ "desconto" + grátis) | Sim (booster/EGP) | Limitado |
| Interstitial | Sim, protegido para usuários novos | Sim, por nível + cooldown | Sim + oferta "sem interstitial" | Não |
| Banner / App Open | Sim / Sim | Sim / não visto | Não visto | Não |
| No-ads IAP | Indício (`noad1/2`) | Sim, 5+ versões | "No interstitial offer" | n/a |
| Fail offer | Não visto | Sim (`failoffer1/2`) | Sim (EGP) | Sim (`trigger_offer_lost_lvl`) |
| Billing | 9.1.0 | 9.0.0 | 8.3.0 | 8.0.0 |
| Atribuição | AppsFlyer | Adjust | AppsFlyer | AppsFlyer |
| Remote config / A-B | Firebase RC+ABT + sistema próprio massivo | Firebase RC+ABT + Satori + Scopely RuleEngine | Backend King + Braze | A/B próprio + Amplitude |
| Analytics | Firebase, ThinkingData | Firebase, Adjust, Satori | Firebase, Braze | Amplitude, Firebase |
| CMP | Usercentrics + UMP | UMP | (não visto) | Usercentrics |

---

## 6. O que aplicar no Chef Blocos

> Contexto do nosso projeto (ver `GDD.md`): Phaser 4 + Vite empacotado com Capacitor, puzzle infinito, monetização híbrida.

### 6.1 Stack de mediação recomendada
1. **AppLovin MAX como mediação principal**, em modo bidding. É o padrão nos dois jogos casuais mais próximos do nosso (Block Blast e Pixel Flow) **[O]**. Redes iniciais, ordenadas pela frequência nos concorrentes: **AdMob/Google bidding, Meta Audience Network, Unity Ads, Liftoff/Vungle, Mintegral, Pangle, Moloco, InMobi, DT Fyber**. Sem waterfall manual no começo.
   - Para Capacitor não existe plugin oficial do MAX. Há duas saídas: escrever um plugin Capacitor fino (Kotlin/Swift) chamando o SDK nativo do MAX, ou começar com `@capacitor-community/admob` usando **AdMob mediation** e migrar depois. **[I]** Se o volume for pequeno no soft launch, AdMob mediation basta. O MAX passa a valer a pena com escala.
   - **Não** copiar a multi-mediação, a exchange própria nem os floors por coorte do Block Blast. Isso exige time de ad-ops e dados. Fica como fase 3.
2. **Consentimento:** Google UMP (já vem com AdMob/MAX). Usercentrics só se formos para a UE com força.
3. **Atribuição:** AppsFlyer ou Adjust (os quatro usam um dos dois). **[I]** Para começar barato: Firebase/GA4 e o relatório de receita do MAX. Adicionar MMP quando houver UA pago.

### 6.2 Formatos e placements
| Formato | Placement no Chef Blocos | Regra inspirada em |
|---|---|---|
| **Rewarded: continue** | Tela de game over: continuar 1×/run | Block Blast (revive) e Pixel Flow (`LevelFailRvContinue`) |
| **Rewarded "com desconto"** | No 2º continue: assistir anúncio + pagar menos gemas | Pixel Flow (`LevelFailDiscountedRvContinue`) |
| **Rewarded: alternativa a booster** | No diálogo de comprar booster, oferecer "assistir anúncio" | Farm Heroes (`buy_booster_dialog.watch_ad`) |
| **Rewarded: x2 recompensa / vida / recuperar streak** | Fim da run, sem vidas, streak diário | GDD + King (`streak_recovery`) |
| **Interstitial** | Só ao voltar para a home após a run. **Nunca para usuários nas primeiras 24h ou nas primeiras N runs.** Cooldown também depois de um rewarded. | Block Blast (`LowMaturityInsertBlock`, `InstallDayShowIntercept`, `RewardShowGateInsertBlock`, `MIN_GAME_END_NUM`) e Pixel Flow (`CheckAfterRewardedCooldown`, `InterstitialTimeConditions`) |
| **Banner** | Rodapé da home apenas. Refresh controlado por config. | Block Blast / Pixel Flow |
| **App Open** | ❌ Não no MVP. Block Blast usa, mas atrapalha retenção em jogo pequeno. | — |

### 6.3 IAP (Play Billing 8+/9, via RevenueCat ou direto)
- Billing: todos estão em **8.0–9.1**. Usar a versão atual (≥ 8) ou o RevenueCat, que já embute.
- **Nomenclatura de SKU versionada**, no estilo do Pixel Flow (`<jogo>_<produto>_v<N>`), para poder testar preço e conteúdo sem reaproveitar SKU. Exemplos: `chefblocos_noads_v1`, `chefblocos_failoffer1_v1`, `chefblocos_gems_550_v1`, `chefblocos_offer_1p1_<tier>`.
- Produtos validados pelos concorrentes: **no-ads** (com variantes em pacote), **fail offer** (o mais forte em Pixel Flow, King e Playrix), **escada/1+1/chain offer**, **cofrinho** (`bank_offer` da Playrix), **passe** (fase 2: todos os três jogos de IAP têm um).
- Tela de derrota com **botões de continue (rewarded | desconto | gemas) + bundle de fail offer** visíveis ao mesmo tempo, como no `LevelFailContinueButtons` + `LevelFailOfferBundleDisplay` do Pixel Flow.

### 6.4 O que deixar no Remote Config e testar em A/B (Firebase Remote Config + A/B Testing)
O Firebase RC+ABT está presente em Block Blast e Pixel Flow **[O]**. Chaves sugeridas, espelhando as categorias que eles parametrizam:
1. `interstitial_configuration` (JSON): `min_runs_before_first` (ex.: 3), `min_hours_since_install`, `cooldown_seconds` (30/45/60), `cooldown_after_rewarded_seconds`, `max_per_session`, `max_per_day`, `enabled`.
2. `rewarded_configuration`: placements ativos, `max_continue_rv_per_run`, `daily_cap`, `discounted_rv_enabled`.
3. `banner_configuration`: `enabled`, `refresh_seconds`.
4. `iap_offers`: SKU ativo de cada oferta (`noads_vN`, `failoffer_vN`), gatilhos (após N runs, após N interstitials vistos) e duração.
5. `difficulty` / "level ease": curva de dificuldade e alívio após várias derrotas (Pixel Flow tem `LevelEase` remoto **[O]**). Isso impacta direto a conversão da fail offer.
6. **Testes A/B prioritários:** (a) intervalo e início do interstitial, medindo retenção D1/D7 × ARPDAU; (b) preço e conteúdo da fail offer; (c) com ou sem rewarded "com desconto"; (d) preço do no-ads; (e) banner on/off.

### 6.5 Analytics mínimo
- Eventos de receita de anúncio com `placement`, `network`, `revenue`, `precision` (é o payload que o MAX entrega e o Pixel Flow encaminha ao Adjust/Firebase **[O]**). Enviar ao Firebase como `ad_impression`.
- Funil por placement: `ad_placement_shown` / `not_filled` / `reward_granted` (padrão King: `trackAppAdPlacementAppeared/NotFilled/IncentiveAwarded` **[O]**).
- Crash: Firebase Crashlytics (Pixel Flow) ou Sentry (Playrix).
