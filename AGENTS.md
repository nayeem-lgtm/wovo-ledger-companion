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

- Prototype only: all data is synthetic and lives in the browser (`src/lib/acct/store.tsx`, localStorage). No backend, no external calls, nothing sent or paid. Why: the brief forbids touching live systems.
- All accounting logic is pure functions in `src/lib/acct` (`engine.ts` for periods, roll-ups, preview, status, aging, journal; `pnl.ts` for the P&L); pages only render. Why: one shared date and partner model for every view.
- Publishers and buyers are single records in the store; accounting views reference them and never keep a second partner list. Why: the brief requires one profile per partner.
- The app renders against the demo "as-of" date in state, never the real clock, so server and browser output match.
- The dated Wovo operations snapshot and its illustrative rows live only in `src/lib/wovo-snapshot.ts`; accounting code never imports it. Why: snapshot figures must not mix with the synthetic ledger.
- Theme: `:root` holds light tokens, `.dark` dark tokens, set on `<html>` by `src/lib/theme.tsx` (default dark). Components use semantic tokens only; print styles force light via `.print-light`.
