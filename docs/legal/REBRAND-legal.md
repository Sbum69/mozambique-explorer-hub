# Termos e Política de Privacidade — versão Rovuma GO de 2027-01-02

**Estado:** decidida pelo responsável a 2027-01-02 (rebranding completo, PR `rebrand/domain-live`). Entra em vigor quando a migração 0092 for aplicada e o site publicado. A versão anterior é a de 23/11/2026 (nome EKAYA). As perguntas abaixo continuam para o advogado rever.

## O que muda (e só isto)

| Onde                                                                                                   | Em vigor (23/11/2026)      | Nova versão        |
| ------------------------------------------------------------------------------------------------------ | -------------------------- | ------------------ |
| Nome da plataforma                                                                                     | "EKAYA Explore" e "EKAYA"  | "Rovuma GO"        |
| Contacto (Termos, secção de contacto; Política, contacto de privacidade; identificação do responsável) | apoio@exploreekaya.com     | apoio@rovumago.com |
| Política, secção 10 (armazenamento local): nomes técnicos das chaves do browser                        | listados (ex.: ekaya.lang) | só a descrição     |

Nenhuma outra frase muda: o texto abaixo foi gerado a partir do código (`src/lib/legal/terms.ts` e
`privacy.ts`) trocando apenas `LEGAL_ENTITY.name`, `LEGAL_ENTITY.product` e `LEGAL_SUPPORT_EMAIL`, e
tirando os nomes técnicos das chaves do browser na secção 10 da Política (as chaves continuam as
mesmas; só deixam de aparecer no texto, a pedido do responsável, para não mostrar o nome antigo).
A identificação do responsável continua "Rovuma GO (em constituição)", com o mesmo responsável e o
NUIT "em processo".

## Perguntas para o advogado

1. A entidade pode aparecer como "Rovuma GO (em constituição)" antes de a empresa existir com esse
   nome? Se a empresa for registada com outra denominação, os textos devem usar a denominação legal
   e "Rovuma GO" como marca.
2. A página **Preços e reembolsos** (`/precos-e-reembolsos`), que os Termos dizem fazer parte deles,
   já mostra o nome Rovuma GO desde o PR do rebranding (só o nome; valores e regras iguais). Confirma
   que a troca do nome nessa página não exige nova aceitação, ou se deve entrar nesta versão.
3. Durante a transição, o email antigo (apoio@exploreekaya.com) continua a receber e a reencaminhar
   para a mesma caixa. Basta indicar o novo, ou devem constar os dois durante algum tempo?

## Como se publica (depois da aprovação)

1. Data de publicação = versão (`2027-01-02`).
2. Código: `LEGAL_ENTITY.name` e `product` = "Rovuma GO", `LEGAL_SUPPORT_EMAIL` = apoio@rovumago.com,
   `LEGAL_VERSIONS` = a data.
3. BD: `drizzle/migrations/0092_legal_versions_rovuma_go.sql` (teste em
   `docs/security/testes/0092_legal_versions_rovuma_go.sql`).
4. Merge → aplicar a migração → Publish, seguidos. Todas as contas aceitam a nova versão uma vez.

---

# Texto completo da nova versão

## Termos de Utilização

### 1. Quem somos e aceitação

O Rovuma GO é uma plataforma de turismo comunitário em Moçambique que liga turistas, negócios locais e comunidades.

- Entidade: Rovuma GO (em constituição)
- Responsável: Sheldon Jasse
- NUIT: em processo
- Email de contacto: apoio@rovumago.com

Ao criar uma conta, aceitas estes Termos e a Política de Privacidade. Podes ver a aplicação sem conta, mas reservar, guardar favoritos, publicar ou participar em jogos exige uma conta.

### 2. O que o Rovuma GO faz — e o que não faz

O Rovuma GO mostra destinos, roteiros, experiências de negócios locais, conteúdos da comunidade, jogos e pontos.

As atividades e os serviços turísticos são prestados pelos negócios, não pelo Rovuma GO. O Rovuma GO é o espaço onde o turista e o negócio se encontram.

### 3. Contas e papéis

- Turista: descobre conteúdos, faz pedidos de reserva, guarda favoritos, publica na comunidade e participa em roteiros e jogos.
- Negócio: o dono regista o negócio, que só aparece ao público depois de aprovado pela administração. Cada negócio tem um único dono.
- Administração: aprova negócios e conteúdos, gere reservas em caso de problema e modera a comunidade.

Tens de ter pelo menos 18 anos, ou usar o Rovuma GO com a autorização de quem tem a tua responsabilidade legal.

Os dados da tua conta têm de ser verdadeiros. És responsável por manter a tua palavra-passe segura e por tudo o que é feito com a tua conta.

### 4. Reservas e cancelamento

- Um pedido de reserva fica pendente até o negócio o confirmar ou rejeitar. Só há pedidos enquanto houver lugares no horário escolhido.
- Se o negócio não responder até à hora de início, o pedido expira e é cancelado automaticamente.
- Podes cancelar um pedido enquanto estiver pendente. Depois de confirmado, fala com o negócio.
- O negócio pode cancelar uma reserva confirmada, indicando o motivo, e marcar a não comparência depois da hora de início.
- O preço mostrado é o que o negócio definiu no momento do pedido.
- Hoje, o pagamento não é feito na aplicação: combina-se diretamente com o negócio.

Quando houver pagamento na aplicação, as regras de pagamento, reembolso e cancelamento das reservas serão publicadas nestes Termos e na página Preços e reembolsos antes de entrarem em vigor.

### 5. Taxas e comissões da plataforma

Hoje, usar o Rovuma GO é gratuito para turistas e o perfil básico é gratuito para negócios. Nenhum negócio é obrigado a aceitar reservas nem a pagar.

O Rovuma GO poderá cobrar aos negócios uma comissão sobre reservas pagas na aplicação, destaques patrocinados e um plano opcional. Os valores em vigor, a forma de pagamento (M-Pesa, fora da aplicação) e as regras de cancelamento e reembolso dos destaques estão na página Preços e reembolsos (/precos-e-reembolsos), que faz parte destes Termos. Nenhum valor é cobrado sem estar publicado nessa página. Um destaque pode ser cancelado com reembolso total antes de ficar ativo; depois de ativo, não há reembolso.

Nada é cobrado sem aviso prévio e sem o negócio aceitar. Antes de aderir, o negócio vê sempre o total descontado: comissão e taxa do fornecedor de pagamento.

Ao turista não serão acrescentadas taxas do Rovuma GO ao preço do negócio.

### 6. Conteúdo patrocinado

Os destaques e campanhas pagos pelos negócios aparecem sempre com a etiqueta "Patrocinado" e em espaços próprios. Não alteram a ordem dos resultados de pesquisa.

Os apoios de entidades (turismo, organizações, marcas) são identificados como tal.

### 7. Responsabilidade dos negócios

- Manter verdadeira e atualizada a informação que publicam: descrição, preços, horários, capacidade, contactos e localização.
- Prestar os serviços confirmados e responder aos pedidos de reserva.
- Ter as licenças exigidas pela lei e cumprir as regras de segurança, de consumo e fiscais da sua atividade.
- Tratar os dados dos clientes que recebem com uma reserva só para essa reserva.

O Rovuma GO pode recusar, suspender ou retirar um negócio que não cumpra estas regras.

### 8. Conteúdo dos utilizadores e moderação

Continuas dono do que publicas (textos, fotos, roteiros, provas). Dás ao Rovuma GO autorização para o mostrar na aplicação enquanto estiver publicado.

- É proibido publicar conteúdo ilegal, ofensivo, discriminatório, enganoso ou publicidade não identificada.
- É proibido publicar dados pessoais ou fotos de outras pessoas sem autorização.
- Só podes publicar fotos que tenhas tirado ou que tenhas direito a usar.

A administração pode rever conteúdos antes de aparecerem, tratar denúncias, retirar conteúdos e suspender contas que não cumpram estas regras.

### 9. Pontos e recompensas

Os pontos não têm valor em dinheiro, não se transmitem e só se usam nas recompensas publicadas na aplicação. Podem ser retirados se a ação que os deu deixar de valer (por exemplo, uma reserva que deixa de estar concluída) ou em caso de abuso.

### 10. Informação turística, mapas e segurança

A informação sobre destinos, atividades e negócios vem dos negócios e de fontes publicadas, e pode mudar. Confirma com o negócio os dados importantes antes de viajar.

Os mapas e as rotas são indicativos. A tua segurança pessoal durante a viagem é da tua responsabilidade: segue as indicações das autoridades locais.

### 11. Limitação de responsabilidade

Dentro do que a lei permite, o Rovuma GO não responde pelos serviços prestados pelos negócios nem por informação publicada por terceiros. Nada nestes Termos limita os direitos que a lei garante aos consumidores.

### 12. Apagar a conta

Podes apagar a conta nas Definições → Privacidade. O que acontece aos teus dados está explicado na Política de Privacidade.

### 13. Alterações a estes Termos

Quando estes Termos mudarem, publicamos uma nova versão com a data. A aplicação pede-te para a aceitares antes de continuares.

### 14. Lei aplicável

Estes Termos regem-se pela lei de Moçambique, sem prejuízo dos direitos que a lei do país de residência garante aos consumidores.

### 15. Contacto

Para qualquer questão sobre estes Termos: apoio@rovumago.com.

---

## Política de Privacidade

### 1. Responsável pelo tratamento

- Entidade: Rovuma GO (em constituição)
- Responsável: Sheldon Jasse
- NUIT: em processo
- Email de contacto: apoio@rovumago.com

Esta política aplica-se à aplicação Rovuma GO. Segue a lei de Moçambique e, para quem está na União Europeia, o Regulamento Geral sobre a Proteção de Dados (RGPD).

### 2. Que dados recolhemos

- Conta: email, nome de utilizador, nome a mostrar e, se quiseres, foto de perfil e telefone. A palavra-passe é guardada cifrada pelo serviço de autenticação; o Rovuma GO nunca a vê.
- Preferências: províncias, interesses e outras escolhas de viagem, e as notificações que silenciaste.
- Reservas: nome, telefone, email, notas, data, horário e número de pessoas.
- Atividade: favoritos, roteiros e o seu progresso, respostas e provas dos jogos, pontos e recompensas, publicações e fotos da comunidade, reações e denúncias.
- Localização: só quando a permites no teu dispositivo, para te mostrar no mapa ou para registar uma prova num local. Podes retirar a permissão a qualquer momento no browser.
- Negócios: dados do negócio e contactos que o dono decide publicar.
- Aceitação destes documentos: versão e data em que aceitaste os Termos e esta Política.
- Dados técnicos: o alojamento regista dados de acesso (endereço IP, browser, páginas vistas) para segurança e estatísticas agregadas de visitas.
- Pedido de adesão (Para negócios): nome do negócio, província, categoria, o teu nome e contacto, se aceitas reservas e a mensagem que escreveres. Para limitar envios abusivos guardamos um código diário calculado a partir do endereço IP, que não permite recuperá-lo.
- Destaques pagos por negócios: referência, datas, valor e o comprovativo de pagamento M-Pesa indicado ao Rovuma GO.
- Assistente de ajuda: as perguntas a que não soube responder são guardadas sem conta nem endereço IP, com emails e números escondidos; as avaliações (ajudou ou não) são anónimas.
- Erros técnicos da aplicação: página, mensagem de erro e versão da app, sem dados pessoais.

### 3. Para que usamos os dados e com que base

- Criar e gerir a tua conta e prestar o serviço que pediste — execução do contrato (estes Termos).
- Enviar o teu pedido de reserva ao negócio e mantê-lo informado — execução do contrato.
- Mostrar o que publicas na comunidade e nos roteiros públicos — execução do contrato; podes apagar o que publicaste.
- Usar a tua localização — consentimento, que podes retirar no browser.
- Enviar notificações na aplicação — execução do contrato. As de reservas e segurança não se podem silenciar; as outras sim, nas Definições.
- Proteger a plataforma contra abuso e fraude — interesse legítimo.
- Publicar estatísticas agregadas de impacto, sem identificar ninguém e sem contas de teste ou da equipa — interesse legítimo.
- Cumprir obrigações legais — obrigação legal.

Não usamos os teus dados para publicidade de terceiros, não os vendemos e não tomamos decisões automáticas com efeitos legais sobre ti.

### 4. Com quem partilhamos

- Negócio da reserva: recebe o nome, o contacto, as notas e os detalhes da reserva que fizeste.
- Público: o que publicas na comunidade e nos roteiros públicos, com o teu nome a mostrar e a tua foto de perfil.
- Subcontratantes que tratam dados por nossa conta: Lovable (alojamento da aplicação e da base de dados), Supabase (base de dados, autenticação e ficheiros) e Cloudflare (rede e execução da aplicação, através do alojamento). Recebem os dados da conta e da atividade guardados na aplicação e os dados técnicos de acesso.
- Serviços chamados pelo teu browser quando usas o mapa: OpenStreetMap ou, quando ativo, Esri/ArcGIS (mosaicos do mapa e imagens de satélite). Recebem o teu endereço IP e a área do mapa vista, não a tua conta. A previsão do tempo vem da MET Norway (Instituto Meteorológico da Noruega), pedida pelo servidor do Rovuma GO só com as coordenadas dos destinos: não recebe dados teus. As direções de um roteiro abrem no Google Maps ou no OpenStreetMap só quando carregas no botão; a partir daí aplicam-se as regras de privacidade desse serviço.

As fontes de letra e as imagens da aplicação são servidas pelo próprio Rovuma GO: não usamos Google Fonts nem bancos de imagens externos. Hoje não há fornecedor de pagamentos na aplicação: os destaques dos negócios pagam-se por M-Pesa, fora da aplicação.

Assistente de ajuda: responde de forma automática a partir das perguntas frequentes do Rovuma GO, sem inteligência artificial generativa. Se um dia passar a usar um fornecedor de inteligência artificial, este será indicado aqui antes de ser usado, com os dados que recebe (a pergunta, sem conta nem endereço IP), e o assistente passará a avisar que as respostas são geradas por IA e podem ter erros.

### 5. Transferências para fora de Moçambique

Alguns subcontratantes tratam dados fora de Moçambique e da União Europeia. Nesses casos, exigimos garantias adequadas, como as cláusulas contratuais aprovadas para o efeito.

### 6. Durante quanto tempo guardamos os dados

| Dados | Prazo |
| Conta, preferências, favoritos e atividade | Enquanto a conta existir. |
| Reservas | Enquanto a conta existir. Se apagares a conta, as reservas passadas ficam com o negócio, sem o teu nome nem contactos. |
| Fotos e provas (comunidade, roteiros e jogos) | Enquanto a conta existir. São apagadas do armazenamento no momento em que a conta é apagada. |
| Perguntas sem resposta e avaliações do assistente | 30 dias, apagadas automaticamente. |
| Registo de erros técnicos | 30 dias, apagado automaticamente. |
| Registo de auditoria das ações de administração | Enquanto for preciso para a segurança e para provar as decisões tomadas; revisto uma vez por ano. |
| Pedidos de adesão | Enquanto forem precisos para o contacto ou, se derem origem a um negócio, enquanto o negócio existir. Podes pedir que sejam apagados. |
| Destaques e comprovativos de pagamento | Pelo prazo exigido pela lei para documentos contabilísticos. |
| Aceitação dos Termos e desta Política | Enquanto a conta existir, como prova. |
| Dados técnicos de acesso | Pelos prazos dos subcontratantes de alojamento. |

Ao apagar a conta: se não tiveres reservas nem outros registos, a conta e os dados são apagados. Se tiveres, a conta é anonimizada e o login deixa de funcionar.

### 7. Os teus direitos

- Acesso e portabilidade: Definições → Privacidade → Exportar os meus dados.
- Retificação: corrige o nome, a foto, o telefone e as preferências em Definições → Perfil e Conta. Para corrigir outros dados (por exemplo, uma reserva ou o email), pede por email, indicando o que está errado e o valor certo.
- Apagamento: Definições → Privacidade → Apagar conta.
- Oposição, limitação e retirada do consentimento: pelo email de contacto, ou no browser, no caso da localização.

Contacto para questões de privacidade: apoio@rovumago.com. Respondemos no prazo de 30 dias a contar do pedido; se o pedido for complexo, avisamos-te dentro desse prazo e o prazo pode ser prolongado, no máximo, por mais 60 dias. Podemos pedir-te que confirmes a identidade antes de responder. Podes também apresentar queixa à autoridade de proteção de dados competente.

### 8. Segurança

As ligações são cifradas (HTTPS). Cada pessoa só tem acesso aos seus próprios dados, por regras aplicadas na base de dados. As fotos privadas são servidas por links temporários. O acesso de administração é limitado à equipa.

### 9. Menores

O Rovuma GO destina-se a maiores de 18 anos. Quem tiver menos de 18 anos só o pode usar com a autorização de quem tem a sua responsabilidade legal.

### 10. Cookies e armazenamento local

Guardamos no teu browser apenas o que a aplicação precisa para funcionar. Não usamos cookies de publicidade nem ferramentas de análise de terceiros, por isso não te pedimos consentimento para cookies. Esta é a lista completa:

| O que é guardado | Para quê e durante quanto tempo |
| Sessão de login (sb-…-auth-token, armazenamento local) | Manter-te com sessão iniciada. Até terminares a sessão. |
| Idioma (cookie e armazenamento local) | Mostrar a aplicação no teu idioma desde a primeira página. O cookie dura 1 ano; o armazenamento local, até o apagares. |
| Tema (armazenamento local) | Lembrar o tema claro ou escuro. Até o apagares. |
| Modo convidado (armazenamento da sessão) | Explorar sem conta. Apagado quando fechas o separador. |
| Recuperação da palavra-passe (armazenamento local) | Reconhecer o link de recuperação que pediste. Válido 1 hora e apagado quando defines a nova palavra-passe. |
| Aviso de armazenamento (armazenamento local) | Não voltar a mostrar este aviso. Até o apagares. |

Versões antigas da aplicação guardavam os favoritos no browser; são passados para a tua conta e apagados do browser. Podes apagar tudo isto nas definições do browser; a aplicação volta aos valores por omissão.

### 11. Alterações a esta Política

Quando esta Política mudar, publicamos uma nova versão com a data. A aplicação pede-te para a aceitares antes de continuares.

---

## Terms of Use

### 1. Who we are and acceptance

Rovuma GO is a community tourism platform in Mozambique that connects tourists, local businesses and communities.

- Entity: Rovuma GO (being incorporated)
- Responsible person: Sheldon Jasse
- NUIT: being registered
- Contact email: apoio@rovumago.com

By creating an account, you accept these Terms and the Privacy Policy. You can browse the app without an account, but booking, saving favourites, posting or taking part in games requires one.

### 2. What Rovuma GO does — and does not do

Rovuma GO shows destinations, itineraries, experiences from local businesses, community content, games and points.

Activities and tourism services are provided by the businesses, not by Rovuma GO. Rovuma GO is the place where tourists and businesses meet.

### 3. Accounts and roles

- Tourist: discovers content, makes booking requests, saves favourites, posts in the community and takes part in itineraries and games.
- Business: the owner registers the business, which only becomes public after the administration approves it. Each business has a single owner.
- Administration: approves businesses and content, handles bookings when there is a problem and moderates the community.

You must be at least 18 years old, or use Rovuma GO with the permission of the person legally responsible for you.

Your account details must be true. You are responsible for keeping your password safe and for everything done with your account.

### 4. Bookings and cancellation

- A booking request stays pending until the business confirms or rejects it. Requests are only possible while the chosen time slot has places.
- If the business does not answer by the start time, the request expires and is cancelled automatically.
- You can cancel a request while it is pending. Once it is confirmed, talk to the business.
- The business can cancel a confirmed booking, giving the reason, and mark a no-show after the start time.
- The price shown is the one the business set at the time of the request.
- Today, payment is not made in the app: it is arranged directly with the business.

When in-app payment exists, the payment, refund and cancellation rules for bookings will be published in these Terms and on the Prices and refunds page before they take effect.

### 5. Platform fees and commissions

Today, Rovuma GO is free for tourists and the basic profile is free for businesses. No business is required to accept bookings or to pay.

Rovuma GO may charge businesses a commission on bookings paid in the app, sponsored highlights and an optional plan. The prices in force, how to pay (M-Pesa, outside the app) and the cancellation and refund rules for highlights are on the Prices and refunds page (/precos-e-reembolsos), which is part of these Terms. Nothing is charged unless it is published on that page. A highlight can be cancelled with a full refund before it goes live; once it is live, there is no refund.

Nothing is charged without prior notice and without the business accepting. Before joining, the business always sees the total deducted: commission and payment provider fee.

Rovuma GO will not add its own fees to the business's price for tourists.

### 6. Sponsored content

Highlights and campaigns paid for by businesses always carry the "Sponsored" label and appear in their own spaces. They do not change the order of search results.

Support from organisations (tourism bodies, NGOs, brands) is identified as such.

### 7. Responsibilities of businesses

- Keep the information they publish true and up to date: description, prices, times, capacity, contacts and location.
- Provide the confirmed services and answer booking requests.
- Hold the licences required by law and follow the safety, consumer and tax rules of their activity.
- Use the customer data they receive with a booking only for that booking.

Rovuma GO may refuse, suspend or remove a business that does not follow these rules.

### 8. User content and moderation

You keep ownership of what you post (texts, photos, itineraries, proofs). You allow Rovuma GO to show it in the app while it is published.

- Posting illegal, offensive, discriminatory or misleading content, or unidentified advertising, is not allowed.
- Posting other people's personal data or photos without their permission is not allowed.
- You may only post photos you took or have the right to use.

The administration may review content before it appears, handle reports, remove content and suspend accounts that do not follow these rules.

### 9. Points and rewards

Points have no cash value, cannot be transferred and can only be used for the rewards published in the app. They may be removed if the action that earned them no longer counts (for example, a booking that is no longer completed) or in case of abuse.

### 10. Tourism information, maps and safety

Information about destinations, activities and businesses comes from the businesses and published sources, and may change. Confirm important details with the business before you travel.

Maps and routes are indicative. Your personal safety while travelling is your responsibility: follow the guidance of local authorities.

### 11. Limitation of liability

To the extent the law allows, Rovuma GO is not liable for services provided by businesses or for information published by third parties. Nothing in these Terms limits the rights the law gives consumers.

### 12. Deleting your account

You can delete your account in Settings → Privacy. What happens to your data is explained in the Privacy Policy.

### 13. Changes to these Terms

When these Terms change, we publish a new dated version. The app asks you to accept it before you continue.

### 14. Governing law

These Terms are governed by the law of Mozambique, without prejudice to the rights consumers have under the law of their country of residence.

### 15. Contact

For any question about these Terms: apoio@rovumago.com.

---

## Privacy Policy

### 1. Data controller

- Entity: Rovuma GO (being incorporated)
- Responsible person: Sheldon Jasse
- NUIT: being registered
- Contact email: apoio@rovumago.com

This policy applies to the Rovuma GO app. It follows the law of Mozambique and, for people in the European Union, the General Data Protection Regulation (GDPR).

### 2. What data we collect

- Account: email, username, display name and, if you choose, a profile photo and phone number. Your password is stored encrypted by the authentication service; Rovuma GO never sees it.
- Preferences: provinces, interests and other travel choices, and the notifications you muted.
- Bookings: name, phone, email, notes, date, time and number of people.
- Activity: favourites, itineraries and their progress, game answers and proofs, points and rewards, community posts and photos, reactions and reports.
- Location: only when you allow it on your device, to show you on the map or to record a proof at a place. You can withdraw the permission at any time in your browser.
- Businesses: business details and the contacts the owner chooses to publish.
- Acceptance of these documents: the version and date on which you accepted the Terms and this Policy.
- Technical data: the hosting service logs access data (IP address, browser, pages viewed) for security and aggregated visit statistics.
- Request to join (For businesses): business name, province, category, your name and contact, whether you take bookings and the message you write. To limit abusive sending we keep a daily code computed from the IP address, which does not allow it to be recovered.
- Highlights paid by businesses: reference, dates, amount and the M-Pesa payment proof given to Rovuma GO.
- Help assistant: questions it could not answer are kept without account or IP address, with emails and numbers hidden; ratings (helped or not) are anonymous.
- Technical errors in the app: page, error message and app version, without personal data.

### 3. Why we use the data and on what basis

- Create and manage your account and provide the service you asked for — performance of the contract (these Terms).
- Send your booking request to the business and keep it informed — performance of the contract.
- Show what you post in the community and in public itineraries — performance of the contract; you can delete what you posted.
- Use your location — consent, which you can withdraw in your browser.
- Send in-app notifications — performance of the contract. Booking and security notifications cannot be muted; the others can, in Settings.
- Protect the platform against abuse and fraud — legitimate interest.
- Publish aggregated impact statistics, identifying no one and excluding test and team accounts — legitimate interest.
- Comply with legal obligations — legal obligation.

We do not use your data for third-party advertising, we do not sell it and we make no automated decisions with legal effects on you.

### 4. Who we share it with

- The business you book with: receives your name, contact, notes and the booking details.
- The public: what you post in the community and in public itineraries, with your display name and profile photo.
- Processors that handle data on our behalf: Lovable (app and database hosting), Supabase (database, authentication and files) and Cloudflare (network and running the app, through the hosting). They receive the account and activity data stored in the app and the technical access data.
- Services your browser calls when you use the map: OpenStreetMap or, when enabled, Esri/ArcGIS (map tiles and satellite imagery). They receive your IP address and the map area viewed, not your account. The weather forecast comes from MET Norway (Norwegian Meteorological Institute), requested by the Rovuma GO server with the destination coordinates only: it receives no data about you. Itinerary directions open in Google Maps or OpenStreetMap only when you press the button; from then on, that service's privacy rules apply.

The app's fonts and images are served by Rovuma GO itself: we do not use Google Fonts or external image banks. Today there is no payment provider in the app: business highlights are paid by M-Pesa, outside the app.

Help assistant: it answers automatically from the Rovuma GO frequently asked questions, without generative artificial intelligence. If it ever uses an artificial intelligence provider, that provider will be listed here before it is used, with the data it receives (the question, without account or IP address), and the assistant will warn that its answers are AI-generated and may contain mistakes.

### 5. Transfers outside Mozambique

Some processors handle data outside Mozambique and the European Union. In those cases we require appropriate safeguards, such as the contractual clauses approved for that purpose.

### 6. How long we keep the data

| Data | Period |
| Account, preferences, favourites and activity | While the account exists. |
| Bookings | While the account exists. If you delete your account, past bookings stay with the business without your name or contacts. |
| Photos and proofs (community, itineraries and games) | While the account exists. They are deleted from storage when the account is deleted. |
| Unanswered questions and ratings of the assistant | 30 days, deleted automatically. |
| Technical error log | 30 days, deleted automatically. |
| Audit log of administration actions | While needed for security and to prove the decisions taken; reviewed once a year. |
| Requests to join | While needed to contact you or, if they lead to a business, while the business exists. You can ask for them to be deleted. |
| Highlights and payment proofs | For the period the law requires for accounting records. |
| Acceptance of the Terms and this Policy | While the account exists, as proof. |
| Technical access data | For the periods set by the hosting processors. |

When you delete your account: if you have no bookings or other records, the account and its data are deleted. If you do, the account is anonymised and you can no longer sign in.

### 7. Your rights

- Access and portability: Settings → Privacy → Export my data.
- Correction: fix your name, photo, phone and preferences in Settings → Profile and Account. To correct other data (for example, a booking or your email), ask by email, saying what is wrong and the right value.
- Erasure: Settings → Privacy → Delete account.
- Objection, restriction and withdrawal of consent: through the contact email, or in your browser for location.

Contact for privacy questions: apoio@rovumago.com. We reply within 30 days of the request; if the request is complex, we tell you within that period and it may be extended by up to 60 more days. We may ask you to confirm your identity before replying. You can also complain to the competent data protection authority.

### 8. Security

Connections are encrypted (HTTPS). Each person can only access their own data, through rules enforced in the database. Private photos are served through temporary links. Administration access is limited to the team.

### 9. Minors

Rovuma GO is intended for people aged 18 or over. People under 18 may only use it with the permission of the person legally responsible for them.

### 10. Cookies and local storage

We only store in your browser what the app needs to work. We use no advertising cookies and no third-party analytics tools, so we do not ask you to consent to cookies. This is the full list:

| What is stored | What for and for how long |
| Sign-in session (sb-…-auth-token, local storage) | Keep you signed in. Until you sign out. |
| Language (cookie and local storage) | Show the app in your language from the first page. The cookie lasts 1 year; local storage, until you clear it. |
| Theme (local storage) | Remember the light or dark theme. Until you clear it. |
| Guest mode (session storage) | Explore without an account. Removed when you close the tab. |
| Password recovery (local storage) | Recognise the recovery link you asked for. Valid for 1 hour and removed when you set the new password. |
| Storage notice (local storage) | Not show this notice again. Until you clear it. |

Older versions of the app kept favourites in the browser; they are moved to your account and removed from the browser. You can clear all of this in your browser settings; the app goes back to its defaults.

### 11. Changes to this Policy

When this Policy changes, we publish a new dated version. The app asks you to accept it before you continue.
