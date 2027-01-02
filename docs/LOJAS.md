# App Rovuma GO na App Store e na Google Play

Estado em 2026-12-17. Branch `mobile/capacitor`. Nada foi publicado em nenhuma loja.

## 1. Recomendação: Capacitor

| Opção                     | Custo de construção                    | Esforço                                     | Risco principal                                                                                          |
| ------------------------- | -------------------------------------- | ------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| **Capacitor (escolhida)** | 0 € (MIT)                              | Baixo: reusa todo o site, já feito neste PR | Apple 4.2 ("site reempacotado") se a app não tiver nada nativo: mitigado na secção 2                     |
| TWA / Bubblewrap          | 0 €                                    | Muito baixo                                 | **Só Android**: não serve para a App Store. Sem câmara, partilha ou push nativos além do que o Chrome dá |
| React Native / Expo       | 0 € (EAS tem plano gratuito, limitado) | Alto: reescrever todos os ecrãs (meses)     | Duas bases de código para manter; o site e a app afastam-se                                              |

Fontes: [Capacitor 9](https://capacitorjs.com/docs/updating/9-0) (Xcode 27+, iOS 16+, Node 24+),
[TWA quick start](https://developer.chrome.com/docs/android/trusted-web-activity/quick-start),
[App Review 4.2](https://developer.apple.com/app-store/review/guidelines/#minimum-functionality).

**Fase 1 (este PR):** a app nativa abre o site publicado (`server.url` = origem canónica) e junta-lhe
funções nativas pela ponte do Capacitor. Uma correção no site chega à app sem nova versão na loja.
A documentação do Capacitor apresenta o `server.url` como opção de desenvolvimento: é a parte
mais frágil desta fase, e é por isso que existe a fase 2.

**Fase 2 (antes ou logo depois do lançamento):** juntar à app o build do cliente (SPA) e manter só
as server functions no servidor. Assim os ecrãs abrem sem rede e o risco 4.2 fica mais baixo. Exige
separar o SSR do TanStack Start, cerca de 1 a 2 semanas.

## 2. Funções nativas (Apple 4.2)

| Função                   | Estado                                                                                                                                                                                                                        |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Localização nativa       | **Feito.** `locateDevice` (`src/lib/native.ts`) usa `@capacitor/geolocation` em "Minha localização" (mapa, roteiro) e na verificação de provas. A permissão só é pedida ao tocar                                              |
| Partilha nativa          | **Feito.** `shareLink` usa `@capacitor/share` (folha de partilha do sistema) no botão Partilhar e nas tarefas de jogo                                                                                                         |
| Roteiro guardado offline | **Feito (PDF).** Na app, "Exportar roteiro" grava o PDF e abre a folha de partilha para o guardar no telemóvel (Ficheiros, Drive, leitor de PDF), onde abre sem rede. A exportação dos dados pessoais usa o mesmo caminho     |
| Câmara e galeria         | **Feito, sem plugin.** Os campos de foto (`<input type="file">`) abrem a câmara ou a galeria nativas pela WebView. Textos de permissão iOS em PT/EN; no Android não é pedida nenhuma permissão de câmara nem de armazenamento |
| Deep links               | **Feito (código).** Os links do site abertos de fora (confirmação de email, recuperação de palavra-passe, roteiro partilhado) abrem dentro da app. Ficam ativos depois de publicar os ficheiros `/.well-known` (secção 4)     |
| Notificações push        | **Preparado, desligado.** Plugin instalado; SQL `0093_push_devices` validado em ROLLBACK e por aprovar. Falta: projeto Firebase (`google-services.json`), chave APNs, aprovação do SQL e o envio no servidor                  |
| Sem rede                 | **Feito.** `mobile/www/offline.html`: página local em PT/EN com "Tentar outra vez"                                                                                                                                            |

Login: email e palavra-passe dentro da app (a sessão fica na WebView). Não há login com Google, por
isso não se aplica o bloqueio do Google a OAuth em WebViews. Se o link de confirmação abrir no
browser (antes de os ficheiros `/.well-known` estarem publicados), a conta fica confirmada na mesma
e a pessoa entra na app com a palavra-passe. O 2FA do administrador funciona como no site (TOTP,
`MfaChallengeGate`).

Eliminação de conta: dentro da app em Definições → Privacidade → Apagar conta (`delete_my_account`,
já existente), e página pública [`/apagar-conta`](../src/routes/apagar-conta.tsx), que é o link web
exigido pela Google ([política](https://support.google.com/googleplay/android-developer/answer/13327111))
e o que a Apple verifica ([5.1.1(v)](https://developer.apple.com/support/offering-account-deletion-in-your-app)).
Ao apagar a conta, os ficheiros da pessoa (`avatars`, `community-photos`, `route-proofs`,
`game-proofs`) são apagados do Storage no mesmo pedido (`deleteMyAccount`,
`src/lib/account-deletion.ts`). A Política de Privacidade em vigor ainda fala numa limpeza periódica;
o texto novo vai na próxima versão legal (`docs/legal/REBRAND-legal.md`).

Política de privacidade pública: `/privacy` (sem login).

## 3. O que está no repositório

- `capacitor.config.ts`: ID `com.rovumago.app` (**por confirmar contigo: não pode mudar depois do
  primeiro envio para a loja**), nome "Rovuma GO", `server.url` = `CANONICAL_ORIGIN` (um teste
  garante que coincidem; ao ligar `BRAND_DOMAIN_LIVE`, mudar `APP_URL` e correr `bunx cap sync`).
- `android/`, `ios/`: projetos nativos (Capacitor 9.2). Ícones e ecrã de arranque gerados a partir de
  `brand/source` por `bun scripts/brand/generate-native-assets.ts`.
- `src/lib/native.ts`: deteção da app e funções nativas, com plugins carregados só dentro da app
  (import dinâmico, sem peso no bundle do site).
- `src/lib/app-links.ts` e rotas `/.well-known/assetlinks.json` e `/.well-known/apple-app-site-association`.
- `.github/workflows/android.yml`: gera o AAB e um APK de debug em cada PR que mexa na app, ou à mão
  (Actions → Android → Run workflow). O AAB só sai assinado com os secrets da chave de upload.

## 4. Passos que só tu podes fazer

1. **Confirmar o ID** `com.rovumago.app`.
2. **Google Play Console**: conta de programador, 25 USD uma vez.
   Contas pessoais criadas depois de 13/11/2023 têm de fazer um **teste fechado com 12 testadores
   durante 14 dias** antes de publicar ([regra](https://support.google.com/googleplay/android-developer/answer/14151465)).
   Com uma organização (precisa de D-U-N-S), essa regra não se aplica.
3. **Chave de upload Android**: criar com `keytool` no teu computador e guardá-la fora do repositório,
   com cópia de segurança. Pôr nos secrets do GitHub (Settings → Secrets → Actions):
   `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.
   Nunca no chat nem num commit. Ativar a Play App Signing.
4. **App Links**: Play Console → App integrity → copiar o SHA-256 do certificado de assinatura da app
   para o secret do servidor `ANDROID_CERT_SHA256` (na Lovable Cloud / Cloudflare). Até lá,
   `/.well-known/assetlinks.json` responde 404 e os links abrem no browser.
5. **Apple Developer Program**: [99 USD por ano](https://developer.apple.com/programs/). Copiar o Team ID
   (Membership) para o secret `APPLE_TEAM_ID`. Ativar a capacidade Associated Domains no App ID
   (o projeto já traz `App.entitlements`).
6. **Build iOS**: precisa de macOS com Xcode 27+. A opção mais barata sem Mac é o
   [Codemagic](https://docs.codemagic.io/billing/pricing/), com 500 minutos macOS M2 grátis por mês para
   contas pessoais, que chegam para várias builds. Num Mac: `bun install`, `bunx cap sync ios`
   (gera os links SPM que o Windows não consegue criar) e depois abrir `ios/App/App.xcodeproj`.
   Alternativa: alugar um Mac na nuvem à hora.
7. **Push** (opcional na v1): criar um projeto Firebase, pôr `android/app/google-services.json`
   (fora do repositório, como secret do workflow), gerar a chave APNs (.p8) e aprovar o SQL 0093.
8. **Redirect URLs do Auth**: confirmar que incluem `https://rovumago.com/**` e
   `https://www.rovumago.com/**` (docs/REBRAND.md). A app usa as mesmas, sem esquema próprio. Desde
   2027-01-02 a app só abre rovumago.com (App Links e Universal Links sem o domínio antigo, que só
   redireciona).

## 5. Requisitos das lojas

| Requisito                   | App Store                                                                                                     | Google Play                                                                                          |
| --------------------------- | ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Capturas                    | iPhone 6,9" (1320×2868) obrigatório; iPad se a app correr em iPad                                             | Mínimo 2 de telemóvel; ícone 512×512 (`brand/source/icon-play-512.png`), imagem de destaque 1024×500 |
| Descrição                   | PT e EN (nome, subtítulo de 30 caracteres, descrição, palavras-chave)                                         | PT e EN (título de 30, descrição curta de 80, descrição longa)                                       |
| Classificação etária        | Questionário (comunidade com conteúdo de utilizadores → moderação e denúncias, que já existem)                | Questionário IARC                                                                                    |
| Privacidade                 | App Privacy: email, nome, telefone, fotos, localização aproximada e precisa (não guardada), dados de reservas | Data safety: o mesmo, com o link `/apagar-conta`                                                     |
| Conta de teste para revisão | Conta de turista dedicada, com as credenciais só no formulário da loja                                        | O mesmo (Acesso à app)                                                                               |
| URL de suporte              | `/privacy` e email de suporte (`SUPPORT_EMAIL`)                                                               | Email de suporte e política de privacidade                                                           |
| Encriptação                 | `ITSAppUsesNonExemptEncryption = false` (só HTTPS)                                                            | não se aplica                                                                                        |

As descrições, as capturas e as respostas aos questionários escrevem-se com os dados reais, quando
a conta da loja existir. Este PR não as inventa.

**Pagamentos dentro da app.** Os destaques pagos e os planos de negócio são serviços digitais usados
dentro da app. Na app só se poderiam vender pela compra integrada da Apple e da Google (App Store
3.1.1, política de Pagamentos da Google Play), e o pagamento por M-Pesa fora da app não é aceite.
Por isso a app nativa esconde-os com `useIsNativeApp()` (`src/lib/native.ts`):

- o pedido de destaque no painel do negócio (`SponsoredSection`);
- o cartão de planos da barra lateral;
- o cartão de destaques e a pergunta frequente sobre eles em `/para-negocios`;
- em `/precos-e-reembolsos`, as secções de destaques, plano, pagamento e reembolso dos destaques.

O site mantém tudo isto. A comissão sobre reservas de atividades (serviços físicos, App Store
3.1.3(e)) continua visível na app.

## 6. Ordem

1. Teste interno: Android pelo APK de debug ou pela faixa de teste interno da Play; iOS pelo TestFlight
   interno (até 100 pessoas da equipa, sem revisão).
2. Teste fechado na Play (12 testadores durante 14 dias, se a conta for pessoal) e TestFlight externo
   (com revisão beta da Apple).
3. Publicação: Play produção (revisão de horas a dias) e App Store (revisão de 24 a 48 h, normalmente).

## 7. Limitações desta fase

- Fase 1 depende da rede: sem internet, só a página offline e os PDFs já guardados.
- A importação de CSV do administrador e outros downloads de ficheiros que não passam por
  `saveFileInApp` não funcionam dentro da app: usar o site para tarefas de administração.
- O build iOS não foi feito (não há Mac). O AAB não foi gerado nesta máquina (não há Java nem
  Android SDK): é gerado pelo workflow quando o PR for aberto.
