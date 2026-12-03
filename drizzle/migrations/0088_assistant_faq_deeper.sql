-- =====================================================================
-- EKAYA — 0088 — Assistente: respostas mais aprofundadas (só dados)
-- 2026-12-03
--
-- Só altera linhas de public.assistant_faq_entries:
--  * guarda a versão atual de 4 entradas em assistant_faq_versions e
--    reescreve-as com as regras reais (roteiros, pontos, jogos, assistente);
--  * acrescenta 12 entradas novas.
-- Todas as regras citadas vêm do código e das funções da BD:
--  points_value / points_on_booking (100 por atividade paga concluída, não no
--  próprio negócio, revertido se a reserva deixar de estar concluída),
--  route_is_rewardable + teto de 300 pontos de roteiros por 24 h (0069),
--  claim_route_games (passaporte pp-<província> 200 XP, Grande Viagem gv 400 XP),
--  my_points_summary (XP não desce ao trocar recompensas), redeem_reward,
--  cancel_my_booking (só pendentes), LEVELS em src/lib/points.ts.
-- Não mexe em esquema, RLS, funções nem noutras tabelas.
-- =====================================================================

-- 1) Versões das entradas que vão ser reescritas (como faz admin_save_faq_entry).
INSERT INTO public.assistant_faq_versions (entry_id, version, snapshot, reason, created_by)
SELECT e.id, e.version, to_jsonb(e), '0088: respostas mais aprofundadas', NULL
  FROM public.assistant_faq_entries e
 WHERE e.slug IN ('roteiros', 'pontos', 'jogos', 'assistente-o-que-faz');

-- 2) Entradas reescritas.
UPDATE public.assistant_faq_entries SET
  answer_pt = 'Em Roteiros vês planos de vários dias, com paragens por ordem e o que fazer em cada uma. Guardas um roteiro, vais marcando as paragens e, em cada paragem, podes enviar uma fotografia como prova. Só os roteiros curados pela equipa do EKAYA (públicos, ativos e aprovados) dão pontos: 20 por paragem comprovada e 150 ao concluir com todas as provas. Concluir um curado com tudo comprovado também dá o passaporte da província ou a Grande Viagem.',
  answer_en = 'In Itineraries you find multi-day plans with ordered stops and what to do at each. Save an itinerary, mark the stops as you go and send a photo as proof at each stop. Only itineraries curated by the EKAYA team (public, active and approved) give points: 20 per proven stop and 150 when you finish with every proof. Finishing a curated one with everything proven also gives the province passport or the Great Journey.',
  links = '[{"path":"/itineraries","pt":"Roteiros","en":"Itineraries"},{"path":"/games","pt":"Jogos e passaportes","en":"Games and passports"}]'::jsonb,
  version = version + 1, updated_at = now()
WHERE slug = 'roteiros';

UPDATE public.assistant_faq_entries SET
  answer_pt = 'Ganhas pontos (XP) com atividades pagas concluídas (100), paragens comprovadas em roteiros curados (20 cada), roteiros curados concluídos com todas as provas (150), jogos verificados (o XP de cada jogo aparece no cartão) e passaportes (200 por província, 400 pela Grande Viagem). Os pontos de roteiros têm um limite de 300 por 24 horas. O XP define o teu nível e nunca desce; o saldo é o que podes trocar pelas recompensas publicadas. Os pontos não têm valor em dinheiro.',
  answer_en = 'You earn points (XP) for completed paid activities (100), proven stops on curated itineraries (20 each), curated itineraries finished with every proof (150), verified games (each game card shows its XP) and passports (200 per province, 400 for the Great Journey). Itinerary points are capped at 300 per 24 hours. XP sets your level and never goes down; your balance is what you can exchange for the published rewards. Points have no cash value.',
  keywords_pt = ARRAY['pontos','recompensas','premios','xp','trocar','voos','gratis','ganhar','saldo','como ganho'],
  keywords_en = ARRAY['points','rewards','prizes','xp','exchange','flights','free','earn','balance','how do i earn'],
  version = version + 1, updated_at = now()
WHERE slug = 'pontos';

UPDATE public.assistant_faq_entries SET
  answer_pt = 'Em Jogos há caças ao tesouro, desafios de fotografia, experiências, quizzes sobre Moçambique, desafios no tempo e desafios sociais, além dos passaportes de província. Cada jogo diz como se comprova (fotografia, quiz ou registo automático na app) e quanto XP dá. Alguns só abrem depois de concluíres outro. Precisas de conta.',
  answer_en = 'In Games there are treasure hunts, photo challenges, experiences, quizzes about Mozambique, timed challenges and social challenges, plus the province passports. Each game says how it is proven (photo, quiz or automatic record in the app) and how much XP it gives. Some open only after you finish another. You need an account.',
  keywords_pt = ARRAY['jogo','jogos','quiz','desafio','desafios','tesouro','caca ao tesouro'],
  keywords_en = ARRAY['game','games','quiz','challenge','challenges','treasure','treasure hunt'],
  version = version + 1, updated_at = now()
WHERE slug = 'jogos';

UPDATE public.assistant_faq_entries SET
  answer_pt = 'Respondo a dúvidas sobre o EKAYA: planear a viagem, reservas e os seus estados, cancelamentos, roteiros curados, pontos, níveis, passaportes, jogos, recompensas, negócios, comunidade, conta e privacidade. Também consulto preços e horários publicados. Não faço reservas, pagamentos nem alterações à conta. Se não souber, digo-te como falar com a equipa.',
  answer_en = 'I answer questions about EKAYA: planning your trip, bookings and their statuses, cancellations, curated itineraries, points, levels, passports, games, rewards, businesses, the community, your account and privacy. I can also look up published prices and schedules. I don''t make bookings, payments or account changes. If I don''t know, I tell you how to reach the team.',
  version = version + 1, updated_at = now()
WHERE slug = 'assistente-o-que-faz';

-- 3) Entradas novas.
INSERT INTO public.assistant_faq_entries
  (slug, topic, kind, question_pt, question_en, answer_pt, answer_en, keywords_pt, keywords_en, links)
VALUES
('saudacao', 'contact', 'faq',
 'Olá!', 'Hi!',
 'Olá! Sou o assistente do EKAYA. Pergunta-me, por exemplo, como planear uma viagem, que roteiros dão pontos, como subir de nível, como funcionam os passaportes ou como registar um negócio.',
 'Hi! I''m the EKAYA assistant. Ask me, for example, how to plan a trip, which itineraries give points, how to level up, how the passports work or how to register a business.',
 ARRAY['ola','oi','bom dia','boa tarde','boa noite','hey','saudacoes'],
 ARRAY['hi','hello','hey','good morning','good afternoon','good evening'],
 '[]'::jsonb),

('planear-viagem', 'itineraries', 'faq',
 'Como planeio uma viagem no EKAYA?', 'How do I plan a trip on EKAYA?',
 'Na página inicial escolhe o destino, os dias e o que procuras, e toca em Ver recomendações: aparecem roteiros e atividades à tua medida. Depois guarda um roteiro, reserva as atividades que quiseres e usa o Mapa para veres o que fica perto. Com conta, as tuas preferências de viagem afinam as sugestões.',
 'On the home page pick the destination, the days and what you are looking for, then tap Show recommendations: itineraries and activities that fit you appear. Then save an itinerary, book the activities you want and use the Map to see what is nearby. With an account, your travel preferences fine-tune the suggestions.',
 ARRAY['planear','planeamento','viagem','organizar','ferias','sugestoes','recomendacoes','por onde comeco'],
 ARRAY['plan','planning','trip','organise','organize','holiday','suggestions','recommendations','where do i start'],
 '[{"path":"/","pt":"Página inicial","en":"Home"},{"path":"/itineraries","pt":"Roteiros","en":"Itineraries"},{"path":"/map","pt":"Mapa","en":"Map"}]'::jsonb),

('roteiros-curados', 'itineraries', 'faq',
 'Que roteiros dão pontos?', 'Which itineraries give points?',
 'Só os roteiros curados pela equipa do EKAYA que estejam públicos, ativos e aprovados. Nesses ganhas 20 pontos por paragem comprovada e 150 ao concluir com todas as provas, até 300 pontos de roteiros por 24 horas. Os roteiros que crias tu podem ser seguidos e comprovados, mas não dão pontos: assim ninguém ganha pontos a repetir roteiros feitos à medida.',
 'Only itineraries curated by the EKAYA team that are public, active and approved. On those you earn 20 points per proven stop and 150 when you finish with every proof, up to 300 itinerary points per 24 hours. Itineraries you create yourself can be followed and proven, but give no points, so nobody earns points by repeating custom itineraries.',
 ARRAY['curado','curados','oficial','oficiais','dao pontos','roteiros dao pontos','que roteiros','limite diario','porque nao ganhei pontos no'],
 ARRAY['curated','official','give points','which itineraries','daily limit'],
 '[{"path":"/itineraries","pt":"Roteiros","en":"Itineraries"}]'::jsonb),

('roteiro-proprio', 'itineraries', 'faq',
 'Posso criar o meu próprio roteiro?', 'Can I create my own itinerary?',
 'Sim. Em Roteiros, com sessão iniciada, montas e guardas o teu plano e acompanhas o progresso das paragens. Os roteiros próprios não dão pontos nem passaportes; para isso segue um roteiro curado pelo EKAYA.',
 'Yes. In Itineraries, signed in, you build and save your own plan and track the progress of its stops. Your own itineraries give no points or passports; for those, follow an itinerary curated by EKAYA.',
 ARRAY['criar roteiro','criar o meu','o meu roteiro','meu proprio roteiro','montar roteiro','personalizar','meu plano','fazer roteiro','roteiro personalizado'],
 ARRAY['create itinerary','build itinerary','custom','my plan','make itinerary','personal itinerary'],
 '[{"path":"/itineraries","pt":"Roteiros","en":"Itineraries"}]'::jsonb),

('passaportes', 'games', 'faq',
 'O que são os passaportes de província e a Grande Viagem?', 'What are the province passports and the Great Journey?',
 'Quando concluis um roteiro curado com todas as paragens comprovadas, ganhas um passaporte: o da província do roteiro (200 XP) ou, se o roteiro passar por duas ou mais províncias, a Grande Viagem (400 XP). Cada passaporte só se ganha uma vez. Vês os teus passaportes em Jogos.',
 'When you finish a curated itinerary with every stop proven, you earn a passport: the one for the itinerary''s province (200 XP) or, if it crosses two or more provinces, the Great Journey (400 XP). Each passport can be earned only once. Your passports are in Games.',
 ARRAY['passaporte','passaportes','grande viagem','carimbo','provincia','colecionar'],
 ARRAY['passport','passports','great journey','stamp','province','collect'],
 '[{"path":"/games","pt":"Jogos","en":"Games"}]'::jsonb),

('niveis', 'points', 'faq',
 'Como subo de nível?', 'How do I level up?',
 'O nível vem do teu XP total: Visitante Curioso (0), Explorador (100), Viajante Comunitário (300), Guardião Local (700) e Embaixador Ekaya (1500). Trocar pontos por recompensas gasta saldo, mas não tira XP, por isso nunca desces de nível.',
 'Your level comes from your total XP: Curious Visitor (0), Explorer (100), Community Traveller (300), Local Guardian (700) and Ekaya Ambassador (1500). Exchanging points for rewards spends your balance but not your XP, so you never drop a level.',
 ARRAY['nivel','niveis','subir','level','embaixador','explorador','guardiao','progresso'],
 ARRAY['level','levels','level up','ambassador','explorer','guardian','progress'],
 '[{"path":"/gamification","pt":"Pontos e recompensas","en":"Points and rewards"}]'::jsonb),

('pontos-nao-recebi', 'points', 'faq',
 'Porque não recebi pontos?', 'Why didn''t I get points?',
 'Os casos mais comuns: a atividade era grátis ou ainda não foi marcada como concluída pelo negócio; a reserva é num negócio teu; o roteiro não é curado pelo EKAYA; a prova da paragem ainda está em revisão; ou atingiste o limite de 300 pontos de roteiros nas últimas 24 horas. Se uma reserva deixar de estar concluída, os pontos dela são retirados. Se nada disto se aplicar, escreve à equipa: {SUPPORT}.',
 'The usual reasons: the activity was free or the business hasn''t marked it completed yet; the booking is at your own business; the itinerary isn''t curated by EKAYA; the stop proof is still under review; or you reached the 300 itinerary-point limit in the last 24 hours. If a booking stops being completed, its points are removed. If none of this applies, write to the team: {SUPPORT}.',
 ARRAY['nao recebi','nao ganhei','porque nao ganhei','nao ganhei pontos','faltam pontos','pontos em falta','sem pontos','nao contou'],
 ARRAY['didn''t get','didn''t i get','why didn''t','did not get','missing points','no points','not counted'],
 '[{"path":"/gamification","pt":"Pontos e recompensas","en":"Points and rewards"}]'::jsonb),

('reservas-estados', 'bookings', 'faq',
 'O que significa cada estado da reserva?', 'What does each booking status mean?',
 'Pendente: o pedido foi enviado e espera resposta do negócio; podes cancelá-lo e, sem resposta, expira à hora de início. Confirmada: o negócio aceitou; para alterar ou cancelar fala com ele. Recusada: o negócio não aceitou. Cancelada: o pedido foi cancelado. Concluída: a atividade aconteceu; se era paga, ganhas 100 pontos.',
 'Pending: the request was sent and awaits the business; you can cancel it and, with no answer, it expires at the start time. Confirmed: the business accepted; to change or cancel, contact them. Rejected: the business declined. Cancelled: the request was cancelled. Completed: the activity took place; if it was paid, you earn 100 points.',
 ARRAY['reserva','estados','pendente','confirmada','recusada','cancelada','concluida','expirou','reserva expirou','pedido expirou','o que significa','estado da reserva'],
 ARRAY['status','statuses','pending','confirmed','rejected','cancelled','completed','expired'],
 '[{"path":"/bookings","pt":"As minhas reservas","en":"My bookings"}]'::jsonb),

('recompensas', 'points', 'faq',
 'Como troco pontos por recompensas?', 'How do I exchange points for rewards?',
 'Em Pontos e recompensas vês as recompensas publicadas, quanto custam e até quando valem. Ao trocar, o custo sai do teu saldo e recebes um código para usar. Não podes trocar recompensas do teu próprio negócio, e algumas têm stock limitado. Se ainda não houver recompensas publicadas, a lista aparece vazia.',
 'In Points and rewards you see the published rewards, what they cost and until when they are valid. When you exchange, the cost comes out of your balance and you get a code to use. You can''t redeem rewards from your own business, and some have limited stock. If no rewards are published yet, the list is empty.',
 ARRAY['recompensa','recompensas','trocar pontos','troco os meus pontos','troco os pontos','resgatar','codigo','premio','beneficio'],
 ARRAY['reward','rewards','exchange points','redeem','code','prize','perk'],
 '[{"path":"/gamification","pt":"Pontos e recompensas","en":"Points and rewards"}]'::jsonb),

('jogos-verificacao', 'games', 'faq',
 'Como são verificados os jogos?', 'How are games verified?',
 'Depende do jogo: com fotografia (a prova pode ser revista pela equipa antes de contar), com um quiz que respondes na app, ou com um registo automático quando fazes a ação na app. O XP só conta depois de o jogo estar verificado e concluído. Alguns jogos abrem só depois de concluíres outro.',
 'It depends on the game: with a photo (the proof may be reviewed by the team before it counts), with a quiz you answer in the app, or with an automatic record when you do the action in the app. XP counts only once the game is verified and finished. Some games open only after you finish another.',
 ARRAY['verificar','verificados','verificacao','sao verificados','provas dos jogos','fotografia','revisao','validar jogo'],
 ARRAY['verify','verification','proof','photo','review','validate game'],
 '[{"path":"/games","pt":"Jogos","en":"Games"}]'::jsonb),

('internet-offline', 'connectivity', 'faq',
 'O EKAYA funciona sem internet?', 'Does EKAYA work offline?',
 'Não: a aplicação precisa de ligação à internet. As páginas são leves e as imagens comprimidas para abrirem mesmo com pouca rede, o que ajuda em muitos destinos de Moçambique.',
 'No: the app needs an internet connection. Pages are light and images compressed so they open even on a weak connection, which helps in many destinations in Mozambique.',
 ARRAY['offline','sem internet','sem rede','rede fraca','dados moveis','ligacao'],
 ARRAY['offline','no internet','no signal','weak connection','mobile data','connection'],
 '[]'::jsonb),

('reservas-quem-ve', 'bookings', 'faq',
 'Quem vê os meus dados quando reservo?', 'Who sees my data when I book?',
 'O negócio da atividade vê o teu pedido para o poder confirmar ou recusar. Outros turistas não veem as tuas reservas. Os teus dados podem ser exportados ou a conta apagada em Definições → Privacidade.',
 'The activity''s business sees your request so it can confirm or decline it. Other travellers don''t see your bookings. You can export your data or delete your account in Settings → Privacy.',
 ARRAY['privacidade reserva','quem ve','dados reserva','partilhado','negocio ve'],
 ARRAY['booking privacy','who sees','booking data','shared','business sees'],
 '[{"path":"/privacy","pt":"Política de Privacidade","en":"Privacy Policy"}]'::jsonb);
