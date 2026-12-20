# Native implementation and remaining coverage

This is a source inventory, not certification. A checked box indicates a code path. See TEST_REPORT for evidence. INVENTORY lists source routes, components and direct calls from the clean baseline. Native screens use Expo Router and React Native. An external arrow opens the configured HTTPS site in the system browser with a separate session. No web view or second account system.

## Traveller and account

- [x] / and /home → Explore. Public catalogue, English and Portuguese, selected locale, theme, search, category filtering, alphabetical sort and account recommendations. Guest access is automatic. The baseline renders Home at both paths despite older redirect guidance.
- [x] /experiences and /experience/$id → commercial details, host, price in MZN, 7-day browsing windows, current capacity and pending requests. Zero-price business slots remain bookable. Community activities never enter this flow. Database rechecks price, time and availability. /bookings includes personal history and pending cancellation. Host decisions use their own RPC.
- [x] /community-experiences → approved active list and exact detail, separate private signed media, bilingual submissions including photo and moderation. /businesses and /business/$id → approved directory, location, contact information and associated activities.
- [x] /map → native atlas using the existing Mercator projection, optional local position, accessible list and verified directions. Detailed tile and satellite map, weather and street zoom stay on web. No community fallback item.
- [x] /itineraries and /itinerary/$id → approved routes, province-first preference groups, alternatives, owner plans, private creation, adding and reordering typed stops, custom titles, editing, import, visibility, sharing, route PDF, private camera proofs, optional GPS, completion, passport claim, reset and deletion. Province covers and pending validation retained. PDF is a text itinerary. Web retains its QR, diagram, booking overlay, detailed map, advanced editing and review.
- [x] /favorites, /dashboard, /preferences and /onboarding → personal panel, saved details, visits, activity recommendations and one destination province saved atomically. Preferences are offered on the account tab. No mandatory wizard or browser-local migration. Legacy profiles may need to reselect a province.
- [x] /signup, /login, /auth/callback, /forgot-password and /reset-password → native signup and password login, terms versions, age affirmation, resend, MFA challenge, enrolment and removal. Email verification and recovery finish on the website. Return and sign in on device. No social provider or direct messaging surfaced in the source.
- [x] /settings, /privacy, /terms, /apagar-conta, /creditos and /precos-e-reembolsos → native profile, avatar, trip preferences, notification categories, device permissions, feedback, data export and rights email. Browser for current contracts, pricing, credits and authenticated deletion. Confirm deployed deletion before release. Local sign-out never indicates account erasure.
- [x] In-app notifications, unread counts, mark one/all, foreground refresh, supported link allowlist. No device push. The web client uses refresh patterns rather than an established subscription to a chat service.
- [x] /community and /community/$postId → published and own posts, search, recent/popular, create, edit, delete, share, react, report, device-local author hiding and admin moderation. Existing linked routes and experiences open. Creating linked references, per-user server blocking and full reporting of other UGC are incomplete.
- [x] /games and /gamification → challenges and quizzes from the game catalogue, task metadata, camera, approved route passports, badges, levels, leaderboard, ledger history and voucher redemption. /voucher/$rewardId is represented by the reward list and codes. Check voucher terms, stock limits, verification and all game families in staging. Unknown challenge types stay on web. Shares record the platform share action, not delivery.
- [x] /impact → selected counts only from platform_impact_stats(). FAQ assistant uses the existing matching engine, live catalogue and slots, optional helpfulness ratings, no logging of unanswered prompts. Web retains full links, conversation and help administration.
- [x] /culture-history and /useful-info include six native bilingual historical chapters and nine travel topics bundled for offline reading. Unconfirmed emergency numbers remain hidden. Medical content, illustrations and live currency tools stay on the website. Confirm time-sensitive local advice before distribution.
- [ ] /news-alerts opens in the browser. Full news reactions, weather and the itinerary sketch remain web features. Some need server functions, others still need native UI. /convite/$token and referral handling remain web-only.

## Business, administration and integrations

- [x] /business-dashboard → owner status, activities, paginated booking reads, upcoming in Mozambique time, confirmation, rejection, cancellation, completion, no-show, voucher validation, inactive reward drafts and activation. /business-register opens web registration. On fresh sign-in the role selects management, traveller setup or the personal dashboard after access checks. Dashboard entry is also role-gated in Account.
- [x] /admin → AAL2 role gate, pending businesses via admin_decide_business, route and community review, post moderation, reports, admin cancellation, experience activation and feedback. These are selected actions. The full web console is still needed.
- [ ] Business profile, compliance documents, activity and schedule management require the authenticated server functions. Additional native UI is still needed for leads, advanced rewards, free activity management, commissions, proof review, owner assignment, launch checks, imports, content, users, announcements and advanced dashboards. Existing RPCs for several of these do not require new backend work. Do not equate this gap with a server limitation.
- [ ] /para-negocios, /recibo/$id, paid highlights and plan checkout are excluded from native purchasing. No paid digital entitlements, store restores or online card payments are claimed. See BACKEND_REQUIREMENTS.
- [ ] /api/stripe/webhook, Lovable email handlers, sitemap and well-known files stay server-side. No app routes expose their secrets. Universal links, push and store billing are not enabled.
- [ ] Localisation of some status codes, category names, permission prompts and all screen-reader behaviour needs PT/EN review. Official source content and partner content may not have translations. Check tablet, large type, gestures, keyboard and Android back on hardware.

## Contract map

| Concern | Existing interface and important fields |
|---|---|
| Identity | Supabase Auth email/password, user metadata display_name, username, terms_version, privacy_version. Bearer scoped reads of profiles, user_roles, profile_provinces, legal_acceptances. accept_legal_documents and save_my_preferences. |
| Discovery | Supabase PostgREST select with RLS. experiences inner join approved businesses and active filter. community_experiences status approved and active. routes is_public, status active and review_status approved. |
| Booking | get_experience_availability(_experience_id,_date), insert bookings with session customer, activity owner, date, time, people, snapshot price and contact. cancel_my_booking(_booking_id), business_decide_booking(_booking_id,_decision,_reason). |
| Plans | save_route_plan(_route_id,_input,_curated), submit_stop_proof, reset_my_route_progress. Private Storage paths start with own UUID. Progress never awards points locally. |
| Engagement | community_posts, community_post_reactions, community_reports, notifications, favorites, destination_visits. submit_platform_feedback, assistant_rate_answer. |
| Games | start_game_quiz, answer_game_quiz, finish_game_quiz, submit_game_step, claim_route_games, my_points_summary, points_leaderboard, redeem_reward(_reward_id,_request_id), validate_voucher. |
| Server | Existing TanStack RPC transport is build-specific. No invented URLs for registration, dashboard writes, deletion cleanup, weather, news, administrators or Stripe. See the typed snapshot in src/integrations/supabase/types.ts and actual argument objects in src/lib. |

## Baseline and boundary

Web uses React 19, TanStack Start SSR, Router, Query, Tailwind, Radix, Leaflet, Supabase and Cloudflare. The existing Capacitor shell loads the hosted origin. This client has no runtime imports from it. Data and permission checks still belong to Supabase. Copied and adapted domain modules, asset credits and type definitions represent the recorded Git revision. Review differences when the web contracts evolve. The repository brand is Rovuma GO while the legacy public domain and legal text still identify EKAYA.
