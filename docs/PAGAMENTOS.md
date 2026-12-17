# Pagamentos com cartão (Stripe): preparação

Estado em 2026-12-17. Branch `payments/stripe-ready`. **Nada cobra:** a flag `PAYMENTS_ENABLED`
está desligada, o SQL 0094 não está aplicado, não há chaves e nenhum ecrã chama o pagamento.
O pagamento de reservas por M-Pesa (manual) continua como está.

## 1. A Stripe funciona em Moçambique?

**Não como conta de comerciante.** A lista de países da Stripe não inclui Moçambique; em África só
aparecem Costa do Marfim, Gana, Quénia, Nigéria e África do Sul, e esses pela Paystack (empresa da
Stripe), não pela Stripe. Fonte: [stripe.com/global](https://stripe.com/global).

| Pergunta                                    | Resposta                                                                                                                                                                                                                                                                                      | Fonte                                                                                                                                                |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Conta Stripe com empresa em Moçambique      | Não suportado                                                                                                                                                                                                                                                                                 | [stripe.com/global](https://stripe.com/global)                                                                                                       |
| Conta Stripe com empresa ou ENI em Portugal | Suportado                                                                                                                                                                                                                                                                                     | [stripe.com/global](https://stripe.com/global)                                                                                                       |
| Pagar negócios moçambicanos pelo Connect    | **Não, de forma direta.** Transferências transfronteiriças só entre plataformas e contas nos EUA, Reino Unido, EEE, Canadá e Suíça; "Stripe doesn't support self-serve cross-border payouts to countries outside the listed regions". Moçambique aparece no Connect só "Available in preview" | [cross-border payouts](https://docs.stripe.com/connect/cross-border-payouts), [how Connect works](https://docs.stripe.com/connect/how-connect-works) |
| Global Payouts (enviar dinheiro para MZ)    | Disponível só para quem envia dos EUA ou do Reino Unido; Portugal está em preview privado (por pedido)                                                                                                                                                                                        | [Global Payouts](https://docs.stripe.com/global-payouts)                                                                                             |
| Cobrar em MZN                               | **Por confirmar.** O MZN aparece nas moedas da Adaptive Pricing e em listas de pagamento, mas não consegui ler a tabela de moedas de cobrança para uma conta portuguesa. Confirmar no Dashboard antes de ligar                                                                                | [currencies](https://docs.stripe.com/currencies), [Adaptive Pricing](https://docs.stripe.com/payments/currencies/localize-prices/adaptive-pricing)   |
| EUR e USD                                   | Suportados (mínimo 0,50 EUR / 0,50 USD por cobrança)                                                                                                                                                                                                                                          | [currencies](https://docs.stripe.com/currencies)                                                                                                     |
| Cartões numa conta portuguesa               | Visa, Mastercard, American Express, JCB, China UnionPay, cartões de débito                                                                                                                                                                                                                    | [currencies](https://docs.stripe.com/currencies)                                                                                                     |
| Apple Pay / Google Pay                      | Apple Pay: clientes em todo o mundo. Google Pay: todo o mundo exceto Índia. Ativam-se no Dashboard e o Checkout mostra-os sozinho                                                                                                                                                             | [Apple Pay](https://docs.stripe.com/apple-pay), [Google Pay](https://docs.stripe.com/google-pay)                                                     |

### Opção recomendada: entidade em Portugal

Uma empresa ou um ENI em Portugal abre a conta Stripe. Implicações, para confirmar com o
contabilista e o advogado antes de avançar:

- **O vendedor perante o turista passa a ser a entidade portuguesa** (merchant of record): é ela que
  aparece no extrato do cartão, que emite fatura e que responde a reembolsos e disputas.
- Registo fiscal em Portugal (NIF, início de atividade, regime de IVA, faturação certificada) e conta
  bancária com IBAN português. A Stripe paga em EUR para essa conta: as cobranças em MZN, se
  existirem, são convertidas, com custo de câmbio.
- **Pagar aos negócios em Moçambique fica fora da Stripe** (por M-Pesa ou transferência), descontada
  a comissão, porque o Connect não chega a Moçambique. A plataforma recebe o valor total e é
  responsável por o entregar: isto pesa na contabilidade, na fiscalidade (incluindo a residência
  fiscal do dono) e talvez no licenciamento como intermediário de pagamentos. **Decisão jurídica.**
- O Connect com comissão automática (`application_fee`) fica pronto para negócios que tenham uma
  conta Stripe num país suportado (`business_stripe_accounts`). Em Moçambique, hoje, nenhum pode ter.

## 2. Regras das lojas (app iOS/Android)

| O que se paga                             | Regra                                                                                                                                                                                                                                                                                                                                                                 | Consequência                                                                                                                                                                                                                                                                  |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reservas de experiências (serviço físico) | Apple [3.1.3(e)](https://developer.apple.com/app-store/review/guidelines/#goods-and-services-outside-of-the-app): bens e serviços consumidos fora da app **têm de** usar outro método (cartão, Apple Pay). Google Play [Payments, secção 3](https://support.google.com/googleplay/android-developer/answer/9858738): serviços físicos ficam fora da faturação da Play | **Stripe permitida dentro da app.** Leitura minha: um passeio presencial é um serviço consumido fora da app (3.1.3(e)); a 3.1.3(d) "one-to-many real-time" trata de serviços digitais em tempo real                                                                           |
| Pontos e recompensas                      | Ganham-se, não se compram                                                                                                                                                                                                                                                                                                                                             | Sem pagamento, sem IAP. Se um dia se venderem pontos, passam a precisar de IAP (Apple 3.1.1 e Play)                                                                                                                                                                           |
| Destaques e plano mensal dos negócios     | Desbloqueiam visibilidade dentro da app: são conteúdo/funcionalidade digital (Apple 3.1.1, Play "in-app features or services")                                                                                                                                                                                                                                        | **Não usar a Stripe para isto dentro da app.** Vender pelo site (como hoje, por M-Pesa) e, na app iOS, não mostrar nem indicar a compra (anti-steering da 3.1.3, salvo storefront dos EUA). **Por fazer:** esconder o pedido de destaque pago na app nativa (`isNativeApp()`) |

## 3. Arquitetura (modo de teste)

```
Turista (reserva confirmada) ──▶ createBookingCheckout (server fn, sessão do turista)
   │                                  │ payment_start_checkout (RLS: só o dono da reserva,
   │                                  │   status confirmed, valor = booking_commission_snapshots.gross_cents)
   │                                  │ Stripe POST /v1/checkout/sessions  (Idempotency-Key checkout:<payment_id>)
   │                                  │ payment_attach_session (service role)
   ◀── url do Checkout ───────────────┘
   │ paga no checkout.stripe.com (cartão, Apple Pay, Google Pay)
   ▼
Stripe ──▶ POST /api/stripe/webhook  (404 com a flag desligada)
              verifica Stripe-Signature (HMAC-SHA256, WebCrypto, tolerância 5 min)
              stripe_apply_event (service role): ignora eventos repetidos (stripe_events),
              confere valor e moeda, nunca volta atrás (pago → expirado), mismatch fica retido
```

- **Só o webhook marca "pago".** O regresso ao `success_url` não muda nada.
- **Idempotência:** chave por pagamento no Checkout e por montante nos reembolsos; `stripe_events`
  impede aplicar o mesmo evento duas vezes; um índice único impede dois pagamentos ativos na mesma
  reserva.
- **Reembolsos:** `createRefund` (parcial ou total; com Connect também devolve a comissão e anula a
  transferência). O webhook `charge.refunded` atualiza `refunded_cents`. **Por fazer antes de ligar:**
  ligar o cancelamento (`cancel_my_booking`, recusa do negócio) ao reembolso, segundo a política de
  `/precos-e-reembolsos`.
- **Moeda:** `STRIPE_CHARGE_CURRENCY` (mzn por omissão). A BD recusa outra moeda
  (`PAYMENT_CURRENCY_NOT_CONFIGURED`) até se decidir uma regra de câmbio: não se inventa uma taxa.
- **Só modo de teste:** `paymentsConfig` recusa chaves `sk_live_`. Passar a produção é uma alteração
  de código revista, não só uma variável.
- Na app (Capacitor), o Checkout abre no browser do sistema (o domínio não está em `allowNavigation`);
  o regresso ao site volta à app pelos App Links.

Ficheiros: `src/lib/payments/` (config, assinatura, cliente da API, webhook, chamadas RPC),
`src/lib/payments.functions.ts`, `src/routes/api/stripe/webhook.ts`, testes em
`src/lib/payments.test.ts`. SQL: `docs/security/propostas/0094_payments_stripe.sql` com o teste
`docs/security/testes/0094_payments_stripe.sql` (16 casos, validado em ROLLBACK).

## 4. Passos para ligar (em modo de teste)

1. Criar a conta Stripe da entidade portuguesa e ficar em **modo de teste**.
2. Confirmar no Dashboard se o MZN pode ser moeda de cobrança e ativar cartões, Apple Pay e Google Pay.
3. Pôr as chaves **nos secrets do servidor** (Lovable Cloud / Cloudflare), nunca no chat nem no
   repositório: `STRIPE_SECRET_KEY` (sk*test*…, de preferência uma restricted key só com Checkout
   Sessions e Refunds) e `STRIPE_WEBHOOK_SECRET` (whsec\_…).
4. Criar o endpoint de webhook `https://<domínio>/api/stripe/webhook` com os eventos
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
   `checkout.session.async_payment_failed`, `checkout.session.expired`, `charge.refunded`.
5. Aprovar o SQL 0094, aplicá-lo como migração em `drizzle/` e acrescentar as funções a `types.ts`.
6. Fazer o botão "Pagar com cartão" nas reservas confirmadas e ligar os reembolsos aos cancelamentos.
7. `PAYMENTS_ENABLED=true` e testar com os cartões de teste da Stripe.

## 5. O que muda nos Termos (para o advogado)

- Quem vende e recebe: a entidade portuguesa como merchant of record, com morada e NIF.
- Pagamento com cartão pela Stripe: quando se cobra (depois de o negócio confirmar), moeda,
  conversão e custos de câmbio.
- Cancelamento, reembolso e prazos; disputas e chargebacks; o que acontece se o negócio cancelar.
- Direito de livre resolução: confirmar se se aplica a exceção para serviços de lazer com data
  marcada (Diretiva 2011/83/UE, art. 16.º, al. l)).
- Privacidade: a Stripe passa a tratar dados de pagamento (entra na lista de subcontratantes ou de
  responsáveis independentes); o Rovuma GO não guarda dados de cartão.
- Para os negócios: comissão descontada, prazos e forma de pagamento (fora da Stripe), faturação.
