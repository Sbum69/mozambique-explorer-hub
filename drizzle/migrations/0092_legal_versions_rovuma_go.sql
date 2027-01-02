-- =====================================================================
-- Rovuma GO — 0092 — Termos e Política: versão de 2027-01-02 com o nome Rovuma GO
--
-- PORQUÊ
--   Rebranding completo (docs/REBRAND.md): o rovumago.com é o domínio principal e o
--   apoio@rovumago.com recebe email. A nova versão dos dois textos troca o nome (EKAYA / EKAYA
--   Explore → Rovuma GO) e o contacto (apoio@exploreekaya.com → apoio@rovumago.com), e tira da
--   lista de armazenamento da Política os nomes técnicos das chaves do browser. Texto completo:
--   docs/legal/REBRAND-legal.md.
--
-- NO CÓDIGO (mesmo PR, rebrand/domain-live)
--   * src/lib/legal/versions.ts: LEGAL_VERSIONS = { terms: '2027-01-02', privacy: '2027-01-02' };
--   * src/lib/app-info.ts: LEGAL_ENTITY.name = product = "Rovuma GO", LEGAL_SUPPORT_EMAIL =
--     apoio@rovumago.com. legal.test.ts confirma que a versão do código e esta coincidem.
--
-- O QUE ACONTECE AOS UTILIZADORES EXISTENTES
--   Como na 0077: todas as contas voltam a ver o LegalAcceptanceGate uma vez. O histórico fica.
--
-- ORDEM OBRIGATÓRIA (código e BD juntos, como na 0077)
--   (1) merge do PR, (2) aplicar esta migração, (3) Publish logo a seguir.
--
-- REVERTER: voltar a correr drizzle/migrations/0077_legal_versions_2026_11_23.sql e repor o código.
-- Teste: docs/security/testes/0092_legal_versions_rovuma_go.sql
-- =====================================================================
CREATE OR REPLACE FUNCTION public.current_legal_versions()
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$ SELECT jsonb_build_object('terms', '2027-01-02', 'privacy', '2027-01-02'); $function$;
REVOKE ALL ON FUNCTION public.current_legal_versions() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_legal_versions() TO authenticated;
