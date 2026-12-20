# Work checklist from the initial review
See INVENTORY.md for page and call index.

- Isolate installation, assets and Expo builds. Preserve Capacitor www, no changes to host CI, root packages, server functions or migrations.
- Port typed Supabase modules with authenticated RLS and in-memory identity boundaries. Test with fixtures only.
- Build PT/EN discovery, itinerary, community, rewards, business, administration and traveller flows. Verify which writes require authenticated TanStack handlers.
- Preserve MFA and document acceptance. Use web confirmation/recovery and full server deletion. Never call deletion RPC alone.
- Keep proof photos private. Require explicit permission, omit background location, avoid map tracking and arbitrary image URLs.
- Check social moderation, physical services vs paid promotion, proposed-only SQL, app links and push infrastructure before enabling.
- Test, document release gaps, review official sources and verify repository boundary.
