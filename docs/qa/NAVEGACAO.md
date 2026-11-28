# Auditoria de navegação (Bloco C, 28/11/2026)

Script: `bun scripts/qa/navigation.ts [--roles=guest,tourist,business] [--links=4]` (ver
`scripts/qa/README.md`). Só leitura: abre cada rota, clica nas ligações internas (`<a href="/…">`,
nunca botões que submetem), volta atrás com o browser e com o `BackButton`, e procura 404, ecrã em
branco (menos de 40 caracteres de texto), redirecionamentos errados e erros na consola. No fim abre
cada ligação interna encontrada (inclui páginas de detalhe).

Corrida: build de produção (`wrangler dev`, Edge), PT, aparência atual.

| Quem      | Estado                              | Notas                                                                                                  |
| --------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Convidado | **PASS** (147 verificações, 0 FAIL) | 20 rotas públicas, 10 privadas (todas → `/login`), 27 cliques com voltar, 16 `BackButton`, 44 ligações |
| Turista   | **BLOCKED**                         | não há `.env.test.local` nesta pasta: sem conta de teste, sem sessão                                   |
| Negócio   | **BLOCKED**                         | idem                                                                                                   |

Falhas corrigidas na app: nenhuma (não houve falhas de navegação). A única falha da 1.ª corrida era
uma expectativa errada do próprio script (`/games` é privada), corrigida no script.

**Por decidir / por fazer:** correr `--roles=tourist,business` com o `.env.test.local` (contas QA).

## Tabela (convidado)

| Quem     | Rota                                              | Ação                                                                 | Resultado | Nota                                                      |
| -------- | ------------------------------------------------- | -------------------------------------------------------------------- | --------- | --------------------------------------------------------- |
| guest    | `/home`                                           | open                                                                 | PASS      | HTTP 200                                                  |
| guest    | `/home`                                           | click /login + browser back                                          | PASS      | /login                                                    |
| guest    | `/home`                                           | click /signup + browser back                                         | PASS      | /signup                                                   |
| guest    | `/home`                                           | click /login?redirect=%2Fdashboard + browser back                    | PASS      | /login?redirect=%2Fdashboard                              |
| guest    | `/home`                                           | click /map + browser back                                            | PASS      | /map                                                      |
| guest    | `/home`                                           | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/map`                                            | open                                                                 | PASS      | HTTP 200                                                  |
| guest    | `/map`                                            | BackButton                                                           | PASS      | /home                                                     |
| guest    | `/map`                                            | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/experiences`                                    | open                                                                 | PASS      | HTTP 200                                                  |
| guest    | `/experiences`                                    | click /para-negocios + browser back                                  | PASS      | /para-negocios                                            |
| guest    | `/experiences`                                    | BackButton                                                           | PASS      | /home                                                     |
| guest    | `/experiences`                                    | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/community`                                      | open                                                                 | PASS      | HTTP 200                                                  |
| guest    | `/community`                                      | BackButton                                                           | PASS      | /home                                                     |
| guest    | `/community`                                      | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/community-experiences`                          | open                                                                 | PASS      | HTTP 200                                                  |
| guest    | `/community-experiences`                          | BackButton                                                           | PASS      | /home                                                     |
| guest    | `/community-experiences`                          | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/businesses`                                     | open                                                                 | PASS      | HTTP 200                                                  |
| guest    | `/businesses`                                     | click /business/ca4de1f1-a045-40b1-b572-9ac5f4820ed0 + browser back  | PASS      | /business/ca4de1f1-a045-40b1-b572-9ac5f4820ed0            |
| guest    | `/businesses`                                     | click /business/9e3a397c-dfe0-42ff-8012-2ea82338b240 + browser back  | PASS      | /business/9e3a397c-dfe0-42ff-8012-2ea82338b240            |
| guest    | `/businesses`                                     | click /business/07f79252-e517-4e4e-a9eb-430b9fc04441 + browser back  | PASS      | /business/07f79252-e517-4e4e-a9eb-430b9fc04441            |
| guest    | `/businesses`                                     | BackButton                                                           | PASS      | /home                                                     |
| guest    | `/businesses`                                     | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/itineraries`                                    | open                                                                 | PASS      | HTTP 200                                                  |
| guest    | `/itineraries`                                    | click /itinerary/22222222-2222-4222-8222-222222222222 + browser back | PASS      | /itinerary/22222222-2222-4222-8222-222222222222           |
| guest    | `/itineraries`                                    | click /itinerary/11111111-1111-4111-8111-111111111111 + browser back | PASS      | /itinerary/11111111-1111-4111-8111-111111111111           |
| guest    | `/itineraries`                                    | click /itinerary/e240ce7c-7782-46d4-9d84-f1276c89b2e6 + browser back | PASS      | /itinerary/e240ce7c-7782-46d4-9d84-f1276c89b2e6           |
| guest    | `/itineraries`                                    | click /itinerary/a412b801-6ffe-4c16-b541-7ff5c9feaf19 + browser back | PASS      | /itinerary/a412b801-6ffe-4c16-b541-7ff5c9feaf19           |
| guest    | `/itineraries`                                    | BackButton                                                           | PASS      | /home                                                     |
| guest    | `/itineraries`                                    | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/culture-history`                                | open                                                                 | PASS      | HTTP 200                                                  |
| guest    | `/culture-history`                                | BackButton                                                           | PASS      | /home                                                     |
| guest    | `/culture-history`                                | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/useful-info`                                    | open                                                                 | PASS      | HTTP 200                                                  |
| guest    | `/useful-info`                                    | BackButton                                                           | PASS      | /home                                                     |
| guest    | `/useful-info`                                    | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/impact`                                         | open                                                                 | PASS      | HTTP 200                                                  |
| guest    | `/impact`                                         | BackButton                                                           | PASS      | /home                                                     |
| guest    | `/impact`                                         | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/news-alerts`                                    | open                                                                 | PASS      | HTTP 200                                                  |
| guest    | `/news-alerts`                                    | BackButton                                                           | PASS      | /home                                                     |
| guest    | `/news-alerts`                                    | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/login`                                          | open                                                                 | PASS      | HTTP 200                                                  |
| guest    | `/login`                                          | click /forgot-password + browser back                                | PASS      | /forgot-password                                          |
| guest    | `/login`                                          | click /business-register + browser back                              | PASS      | /business-register                                        |
| guest    | `/login`                                          | click /signup + browser back                                         | PASS      | /signup                                                   |
| guest    | `/login`                                          | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/signup`                                         | open                                                                 | PASS      | HTTP 200                                                  |
| guest    | `/signup`                                         | click /login + browser back                                          | PASS      | /login                                                    |
| guest    | `/signup`                                         | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/forgot-password`                                | open                                                                 | PASS      | HTTP 200                                                  |
| guest    | `/forgot-password`                                | click /login + browser back                                          | PASS      | /login                                                    |
| guest    | `/forgot-password`                                | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/business-register`                              | open                                                                 | PASS      | HTTP 200                                                  |
| guest    | `/business-register`                              | click /login?redirect=%2Fbusiness-register + browser back            | PASS      | /login?redirect=%2Fbusiness-register                      |
| guest    | `/business-register`                              | click /signup?redirect=%2Fbusiness-register + browser back           | PASS      | /signup?redirect=%2Fbusiness-register                     |
| guest    | `/business-register`                              | BackButton                                                           | PASS      | /login                                                    |
| guest    | `/business-register`                              | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/para-negocios`                                  | open                                                                 | PASS      | HTTP 200                                                  |
| guest    | `/para-negocios`                                  | click /business-register + browser back                              | PASS      | /business-register                                        |
| guest    | `/para-negocios`                                  | click /precos-e-reembolsos + browser back                            | PASS      | /precos-e-reembolsos                                      |
| guest    | `/para-negocios`                                  | click /privacy + browser back                                        | PASS      | /privacy                                                  |
| guest    | `/para-negocios`                                  | click /terms + browser back                                          | PASS      | /terms                                                    |
| guest    | `/para-negocios`                                  | BackButton                                                           | PASS      | /home                                                     |
| guest    | `/para-negocios`                                  | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/terms`                                          | open                                                                 | PASS      | HTTP 200                                                  |
| guest    | `/terms`                                          | BackButton                                                           | PASS      | /home                                                     |
| guest    | `/terms`                                          | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/privacy`                                        | open                                                                 | PASS      | HTTP 200                                                  |
| guest    | `/privacy`                                        | BackButton                                                           | PASS      | /home                                                     |
| guest    | `/privacy`                                        | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/creditos`                                       | open                                                                 | PASS      | HTTP 200                                                  |
| guest    | `/creditos`                                       | BackButton                                                           | PASS      | /home                                                     |
| guest    | `/creditos`                                       | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/precos-e-reembolsos`                            | open                                                                 | PASS      | HTTP 200                                                  |
| guest    | `/precos-e-reembolsos`                            | click /terms + browser back                                          | PASS      | /terms                                                    |
| guest    | `/precos-e-reembolsos`                            | click /para-negocios + browser back                                  | PASS      | /para-negocios                                            |
| guest    | `/precos-e-reembolsos`                            | click /privacy + browser back                                        | PASS      | /privacy                                                  |
| guest    | `/precos-e-reembolsos`                            | click /creditos + browser back                                       | PASS      | /creditos                                                 |
| guest    | `/precos-e-reembolsos`                            | BackButton                                                           | PASS      | /para-negocios                                            |
| guest    | `/precos-e-reembolsos`                            | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/dashboard`                                      | open                                                                 | PASS      | HTTP 200 → /login                                         |
| guest    | `/dashboard`                                      | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/bookings`                                       | open                                                                 | PASS      | HTTP 200 → /login                                         |
| guest    | `/bookings`                                       | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/favorites`                                      | open                                                                 | PASS      | HTTP 200 → /login                                         |
| guest    | `/favorites`                                      | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/gamification`                                   | open                                                                 | PASS      | HTTP 200 → /login                                         |
| guest    | `/gamification`                                   | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/games`                                          | open                                                                 | PASS      | HTTP 200 → /login                                         |
| guest    | `/games`                                          | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/preferences`                                    | open                                                                 | PASS      | HTTP 200 → /login                                         |
| guest    | `/preferences`                                    | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/settings`                                       | open                                                                 | PASS      | HTTP 200 → /login                                         |
| guest    | `/settings`                                       | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/business-dashboard`                             | open                                                                 | PASS      | HTTP 200 → /login                                         |
| guest    | `/business-dashboard`                             | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/settings`                                       | open                                                                 | PASS      | HTTP 200 → /login                                         |
| guest    | `/settings`                                       | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/admin`                                          | open                                                                 | PASS      | HTTP 200 → /login                                         |
| guest    | `/admin`                                          | console                                                              | PASS      | 0 errors                                                  |
| guest    | `/business/ca4de1f1-a045-40b1-b572-9ac5f4820ed0`  | link (seen on /businesses)                                           | PASS      | HTTP 200; /business/ca4de1f1-a045-40b1-b572-9ac5f4820ed0  |
| guest    | `/business/9e3a397c-dfe0-42ff-8012-2ea82338b240`  | link (seen on /businesses)                                           | PASS      | HTTP 200; /business/9e3a397c-dfe0-42ff-8012-2ea82338b240  |
| guest    | `/business/07f79252-e517-4e4e-a9eb-430b9fc04441`  | link (seen on /businesses)                                           | PASS      | HTTP 200; /business/07f79252-e517-4e4e-a9eb-430b9fc04441  |
| guest    | `/itinerary/22222222-2222-4222-8222-222222222222` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/22222222-2222-4222-8222-222222222222 |
| guest    | `/itinerary/11111111-1111-4111-8111-111111111111` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/11111111-1111-4111-8111-111111111111 |
| guest    | `/itinerary/e240ce7c-7782-46d4-9d84-f1276c89b2e6` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/e240ce7c-7782-46d4-9d84-f1276c89b2e6 |
| guest    | `/itinerary/a412b801-6ffe-4c16-b541-7ff5c9feaf19` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/a412b801-6ffe-4c16-b541-7ff5c9feaf19 |
| guest    | `/itinerary/bd58b0e5-c608-4195-9b6f-e25d081d5651` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/bd58b0e5-c608-4195-9b6f-e25d081d5651 |
| guest    | `/itinerary/f25ba8dc-d51a-4de3-91d9-8c8777d9c198` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/f25ba8dc-d51a-4de3-91d9-8c8777d9c198 |
| guest    | `/itinerary/518d3914-802c-43ab-ac59-cd3e079c0a67` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/518d3914-802c-43ab-ac59-cd3e079c0a67 |
| guest    | `/itinerary/4777909a-67e8-4f5c-a6d7-0af4a9d15b7f` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/4777909a-67e8-4f5c-a6d7-0af4a9d15b7f |
| guest    | `/itinerary/4e5b9257-a000-409c-b636-d9b6e1697497` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/4e5b9257-a000-409c-b636-d9b6e1697497 |
| guest    | `/itinerary/6024521a-46a5-47ed-b560-a3f09a7b3b9f` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/6024521a-46a5-47ed-b560-a3f09a7b3b9f |
| guest    | `/itinerary/9ad0d3f4-0dc2-4953-b844-a434792c79aa` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/9ad0d3f4-0dc2-4953-b844-a434792c79aa |
| guest    | `/itinerary/7e05fddf-33ef-4a12-853c-040aa90695c6` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/7e05fddf-33ef-4a12-853c-040aa90695c6 |
| guest    | `/itinerary/9ab51ac6-2823-4496-bfd5-f2aac0fd02d8` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/9ab51ac6-2823-4496-bfd5-f2aac0fd02d8 |
| guest    | `/itinerary/1e0486c7-4c4c-4f0e-b136-490164f77707` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/1e0486c7-4c4c-4f0e-b136-490164f77707 |
| guest    | `/itinerary/739a3ed2-9420-43d7-ae8a-b52ebb3b4ca7` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/739a3ed2-9420-43d7-ae8a-b52ebb3b4ca7 |
| guest    | `/itinerary/0b320db4-68fc-4a5e-8c94-2b7f5270d7a1` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/0b320db4-68fc-4a5e-8c94-2b7f5270d7a1 |
| guest    | `/itinerary/86b9761a-bcd2-4ca5-8141-df5aa713b8e1` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/86b9761a-bcd2-4ca5-8141-df5aa713b8e1 |
| guest    | `/itinerary/ba61c304-08f1-4eeb-9a81-c6cc8988d308` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/ba61c304-08f1-4eeb-9a81-c6cc8988d308 |
| guest    | `/itinerary/1e511d5a-245b-4183-b046-4cae4f2521ba` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/1e511d5a-245b-4183-b046-4cae4f2521ba |
| guest    | `/itinerary/cd087d9b-e75f-44c6-a096-8cf80deccc04` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/cd087d9b-e75f-44c6-a096-8cf80deccc04 |
| guest    | `/itinerary/f9f8d504-ebff-458b-bc58-aad4203a70b3` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/f9f8d504-ebff-458b-bc58-aad4203a70b3 |
| guest    | `/itinerary/487c094a-4332-4156-a897-2c0723a276b5` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/487c094a-4332-4156-a897-2c0723a276b5 |
| guest    | `/itinerary/eb04de88-9666-4a92-b2d6-e2ef574f505b` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/eb04de88-9666-4a92-b2d6-e2ef574f505b |
| guest    | `/itinerary/74f1f693-0a3a-42d6-9034-e71b731bf517` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/74f1f693-0a3a-42d6-9034-e71b731bf517 |
| guest    | `/itinerary/e2297f35-1571-4c6b-89c9-3acd696e4339` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/e2297f35-1571-4c6b-89c9-3acd696e4339 |
| guest    | `/itinerary/1110aa71-8f25-402c-a459-70b2bd3c24c5` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/1110aa71-8f25-402c-a459-70b2bd3c24c5 |
| guest    | `/itinerary/2a6fa184-53d4-4ba4-b5f7-2065edf11560` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/2a6fa184-53d4-4ba4-b5f7-2065edf11560 |
| guest    | `/itinerary/1c1abddf-766b-46eb-bdd2-ff9f7136ac47` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/1c1abddf-766b-46eb-bdd2-ff9f7136ac47 |
| guest    | `/itinerary/13b37be9-d9ec-4dd8-92aa-ddb637605bec` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/13b37be9-d9ec-4dd8-92aa-ddb637605bec |
| guest    | `/itinerary/86755dfc-9139-4f77-8909-9083cdbeb15f` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/86755dfc-9139-4f77-8909-9083cdbeb15f |
| guest    | `/itinerary/c221ac22-aa4f-432a-b721-eaa1fa4986a5` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/c221ac22-aa4f-432a-b721-eaa1fa4986a5 |
| guest    | `/itinerary/1f88eead-8846-4232-ac4e-1847a634afa5` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/1f88eead-8846-4232-ac4e-1847a634afa5 |
| guest    | `/itinerary/ecfb0b1d-c90b-4829-ab65-777a6c801956` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/ecfb0b1d-c90b-4829-ab65-777a6c801956 |
| guest    | `/itinerary/59bb9d76-9db2-43ff-8256-d46955bad3e5` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/59bb9d76-9db2-43ff-8256-d46955bad3e5 |
| guest    | `/itinerary/7b37b060-a92e-41b9-8ae4-b7b6742e6b98` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/7b37b060-a92e-41b9-8ae4-b7b6742e6b98 |
| guest    | `/itinerary/6c01d99b-c4d9-4591-9e7d-79c6840c6ffe` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/6c01d99b-c4d9-4591-9e7d-79c6840c6ffe |
| guest    | `/itinerary/afc3e0be-ac24-4fd5-aeb5-2710475cf656` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/afc3e0be-ac24-4fd5-aeb5-2710475cf656 |
| guest    | `/itinerary/0842e842-6325-441b-9e0b-75cb2e39bc6a` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/0842e842-6325-441b-9e0b-75cb2e39bc6a |
| guest    | `/itinerary/1b4d8dff-e1a7-496a-956d-fc55ec297ce8` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/1b4d8dff-e1a7-496a-956d-fc55ec297ce8 |
| guest    | `/itinerary/4fb7253e-f3cc-4576-9324-6edb7f4c9902` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/4fb7253e-f3cc-4576-9324-6edb7f4c9902 |
| guest    | `/itinerary/47dfb35b-c5ed-47cf-8e84-d0668fc385ed` | link (seen on /itineraries)                                          | PASS      | HTTP 200; /itinerary/47dfb35b-c5ed-47cf-8e84-d0668fc385ed |
| tourist  | `-`                                               | session                                                              | SKIP      | no test account                                           |
| business | `-`                                               | session                                                              | SKIP      | no test account                                           |

## Barra de ações da página inicial por papel (28/11/2026)

O segundo botão da barra (`HomeCta`) depende do papel (regra em `src/lib/home-cta.ts`, testada em
`src/lib/home-cta.test.ts`):

| Quem                                     | Botão                                                                                                               | Destino                             |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| Visitante                                | "Explorar a app" / "Open the app"                                                                                   | `/login` (depois o painel do papel) |
| Turista                                  | "Explorar a app"                                                                                                    | `/dashboard`                        |
| Negócio (sem papel de admin)             | **"Explorar o painel do negócio" / "Open the business panel"**, subtítulo "Reservas, recompensas e disponibilidade" | `/business-dashboard`               |
| Admin (também se tiver papel de negócio) | "Explorar a app"                                                                                                    | `/admin`                            |

Só o caso do negócio mudou. Verificado por teste unitário. No browser: NOT RUN para turista,
negócio e admin (não há `.env.test.local` nesta pasta, por isso não há sessão).
