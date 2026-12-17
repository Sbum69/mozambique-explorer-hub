-- =====================================================================
-- Rovuma GO — 0092 — Termos e Política: nova versão com o nome Rovuma GO (PROPOSTA, não aplicada)
--
-- PORQUÊ
--   Rebranding (docs/REBRAND.md). A nova versão dos dois textos só troca o nome (EKAYA / EKAYA
--   Explore → Rovuma GO) e o contacto (apoio@exploreekaya.com → apoio@rovumago.com). Nenhuma outra
--   frase muda. Texto completo para o advogado: docs/legal/REBRAND-legal.md.
--
-- DATA DA VERSÃO
--   'AAAA-MM-DD' é substituído pela data de publicação (a do dia em que o advogado aprova e se
--   publica). Não se inventa uma data: o ficheiro não corre sem a troca. Na mesma alteração:
--     * src/lib/legal/versions.ts: LEGAL_VERSIONS = { terms: 'AAAA-MM-DD', privacy: 'AAAA-MM-DD' };
--     * src/lib/app-info.ts: LEGAL_ENTITY.name = "Rovuma GO", product = "Rovuma GO",
--       LEGAL_SUPPORT_EMAIL = apoio@rovumago.com (só com o email a receber, BRAND_DOMAIN_LIVE);
--     * copiar este ficheiro para drizzle/migrations/NNNN_legal_versions_rovuma_go.sql + journal +
--       snapshot (legal.test.ts confirma que a versão do código e a da migração coincidem).
--
-- O QUE ACONTECE AOS UTILIZADORES EXISTENTES
--   Como na 0077: todas as contas voltam a ver o LegalAcceptanceGate uma vez. O histórico fica.
--
-- ORDEM OBRIGATÓRIA (código e BD juntos, como na 0077)
--   (1) merge do PR com a versão legal, (2) aplicar esta migração, (3) Publish logo a seguir.
--
-- REVERTER: voltar a correr drizzle/migrations/0077_legal_versions_2026_11_23.sql e repor o código.
-- Teste: docs/security/testes/0092_legal_versions_rovuma_go.sql
-- =====================================================================
CREATE OR REPLACE FUNCTION public.current_legal_versions()
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$ SELECT jsonb_build_object('terms', 'AAAA-MM-DD', 'privacy', 'AAAA-MM-DD'); $function$;
REVOKE ALL ON FUNCTION public.current_legal_versions() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_legal_versions() TO authenticated;
