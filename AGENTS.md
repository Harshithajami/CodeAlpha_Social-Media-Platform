<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- All signed-in pages live under `src/routes/_authenticated/`; its `route.tsx` gates them and puts `userId` in route context. Why: one gate, no per-page auth code.
- Reads and writes of social data go through `src/lib/social.ts` using the browser client; the database's row-level rules are the enforcement. Why: every page is client-only behind sign-in, so server functions add nothing.
- Writes use `useSocialMutation`, which refreshes every cached query. Why: likes, follows and comments change counts on several pages.
- Auth state has a single listener in `src/routes/__root.tsx`, shared through `useSession()`. Why: extra listeners thrash the router and cache.
- The display name lives in `src/lib/head.ts`, `src/components/brand.tsx` and the root head; change all three on a rename.
