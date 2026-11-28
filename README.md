# foodies-web

The **Foodies** web app: a full-page chat with an AI food-ordering assistant that remembers your taste across
every restaurant on the platform, plus an admin console. React 19 + Vite + TypeScript, generative UI with
[OpenUI](https://www.openui.com), hosted on Vercel.

It talks **only** to the `foodies-agent` HTTP API. Supabase JS is used solely in `src/auth/` to sign in and
read the access token, which is sent to the agent as `Authorization: Bearer …`.

## Live demo

- App: **https://foodies-taste.vercel.app**. Demo credentials are provided separately with the submission.
- Agent API: https://foodies-agent.onrender.com (`/health`). Free tier: it sleeps when idle, so the first
  request after a while takes up to about a minute; the app shows a "waking up" note and retries.

## Pages

| Path | Who | What |
|---|---|---|
| `/login` | anyone | Email + password (no sign-up). |
| `/`, `/c/:id` | signed-in customer (a platform admin is sent to `/admin`) | Chat: conversation sidebar (new, switch, delete), streaming replies with tool-progress chips, Markdown + GenUI rendering, 👍/👎 per reply (👎 asks for an optional comment), current-restaurant chip, **What I know about you** drawer (active preferences with remove, "based on your ratings"), English / العربية (Saudi dialect) toggle with full RTL. |
| `/admin/overview` | platform admin | Landing page: KPI tiles (users, active 7d/30d, conversations, messages, orders served, revenue, average order value, average rating, helpful %), top restaurants / dishes / cuisines, what users want (allergies, diets, likes, dislikes, spice, budget), memory health, language split, recent conversations. Names link to profiles, titles to transcripts. |
| `/admin/settings` | platform admin | Provider (OpenRouter uses the platform key; others take a write-only API key), model (from `/admin/models` in the order the API gives, with its friendly names, or any other id), reasoning effort, thinking, GenUI on/off, persona prompt. |
| `/admin/conversations[/:id]` | platform admin | Conversation log and transcript, with tool calls and feedback per message. |
| `/admin/feedback` | platform admin | Helpful %, totals, recent feedback linking to conversations. |
| `/admin/users[/:id]` | platform admin | Users → profile: preferences incl. superseded/retracted history ("replaced by"), learned affinities, orders and ratings, an **AI-generated** summary with date, model and Regenerate. |

## How the generative UI works

The assistant replies in Markdown and may end with one fenced ` ```openui-lang ` program, e.g.

```
root = Reply([cards, next])
cards = MenuItemCards([{id: "6f1c…", reason: "You rated the Butter Chicken at Spice Route 5★"}])
next = QuickReplies(["Order it", "Something vegetarian"])
```

- **Components take ids, not data.** `MenuItemCards` loads names, prices and allergens from
  `GET /menu-items?ids=…`; `OrderCard` loads `GET /orders/{id}`. Unknown ids render nothing, so the model
  cannot invent a dish or a price.
- **Four components** under a `Reply` root (`src/genui/`):
  - `MenuItemCards`: dish cards with the model's reason and an "Order this" button.
  - `OrderCard`: review the cart, then Confirm or Cancel. It polls Confirmed → Preparing → Served, then asks
    for 1–5 stars per item.
  - `RestaurantPicker`: Leaflet + OpenStreetMap. Drop a pin to list nearby restaurants, or pick one from the
    list or the dropdown.
  - `QuickReplies`: tappable next steps.

  Buttons send a chat message, carrying `restaurant_id` or `location` when relevant.
- **One library, two consumers.** `src/genui/library.tsx` drives the browser renderer *and* the model prompt:
  `npm run genui:prompt` runs the OpenUI CLI and writes `genui/prompt.txt`. `foodies-agent` vendors a
  byte-identical copy (`foodies_agent/genui_prompt.txt`) and appends its own rules. **When the library
  changes, regenerate the prompt and copy it to the agent repo by hand.** Never reorder component props, because
  stored replies are positional.
- Confirming an order is a button press (`POST /orders/{id}/confirm`), never something the model decides.
- With GenUI switched off in admin settings, the agent sends plain Markdown and the same code path renders it.

## Run locally

```sh
npm install
cp .env.example .env.local     # fill in the values
npm run dev                    # http://localhost:5173
```

No backend yet? Set `VITE_USE_MOCKS=true`: an in-browser mock of the agent API (`src/api/mock.ts`, scripted chat,
in-memory data) makes every page clickable. Sign in with any seeded email from `src/api/mock.ts` and any password.

```sh
npm test             # vitest: OpenUI parsing, split(), SSE parser, component rendering, role routing, theme, model list
npm run typecheck    # tsc -b
npm run build        # typecheck + production build into dist/
npm run genui:prompt # regenerate genui/prompt.txt from the component library
```

### Environment variables

| Var | Meaning |
|---|---|
| `VITE_AGENT_URL` | Base URL of foodies-agent, e.g. `https://foodies-agent.onrender.com` |
| `VITE_SUPABASE_URL` | Supabase project URL (sign-in only) |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon key (public by design; RLS protects the data) |
| `VITE_USE_MOCKS` | `true` to use the in-browser mock API instead of the agent (default `false`) |

## Run with Docker

```sh
docker build -t foodies-web \
  --build-arg VITE_AGENT_URL=http://localhost:8080 \
  --build-arg VITE_SUPABASE_URL=https://<ref>.supabase.co \
  --build-arg VITE_SUPABASE_ANON_KEY=<anon key> .
docker run --rm -p 8081:8080 foodies-web    # http://localhost:8081
```

Node builds the app, then an unprivileged nginx serves `dist/` with an SPA fallback (`nginx.conf`: every
unknown path loads `index.html`, like `vercel.json`). Vite inlines `VITE_*` variables at **build** time, so they are
build args (`VITE_USE_MOCKS` too, default `false`); a different agent or project means a rebuild. That is simpler
than a runtime `env.js` substitution and needs no code change; the anon key is public by design. The agent must
allow the origin (`ALLOWED_ORIGINS=http://localhost:8081`). To run web, agent and docs together, use
`compose.yaml` in [foodies-agent](https://github.com/Mateeb11/foodies-agent#run-with-docker). Vercel deploys
are unchanged.

## Deploy (Vercel)

Import the repo as a Vite project (build `npm run build`, output `dist`), set the four env vars, deploy.
`vercel.json` rewrites every path to `index.html` so deep links like `/c/:id` and `/admin/users/:id` work. Add the
Vercel URL to the agent's `ALLOWED_ORIGINS`. Live: https://foodies-taste.vercel.app (Git-connected: pushes to
`main` deploy to production).

## Accounts and roles

Demo credentials are provided separately with the submission (not in this repo). A **platform admin** only sees
the admin console: `/` and `/c/:id` redirect to `/admin`, and there is no chat link or "New chat" for them.
Customers cannot open `/admin`.

## Theme

Light and dark themes are CSS variables (`src/styles.css`: `:root` and `:root[data-theme="dark"]`). The default
follows the OS (`prefers-color-scheme`); the sun/moon button in the header (and on the login page) switches it and
remembers the choice in `localStorage` (`foodies.theme`). A small script in `index.html` applies it before the first
paint, `src/theme.ts` keeps it in sync. Leaflet's controls are mapped onto the same tokens.

## Layout

```
src/auth/     the only place that imports Supabase
src/api/      fetch wrapper, endpoint functions, SSE reader, TS types, mock API
src/genui/    OpenUI library, components, prompt options, split()
src/chat/     chat page, sidebar, messages, composer, memory drawer, feedback
src/admin/    admin pages
src/i18n/     en/ar (Saudi dialect) dictionaries, useI18n(), money/date formatting
src/theme.ts  light/dark theme (OS default, saved choice)
genui/        generated prompt.txt (+ spec)
```

## Known limitations

- The agent runs on Render's free tier and sleeps when idle, so the first request can take about 50 s. The app
  pings `/health` on load, shows a "waking up" note and retries `/me` for up to 90 s.
- Replies stream once; a stream that drops mid-reply is not resumed (the user can press Retry). Switching
  conversations mid-stream stops updating the old one on screen, but the server still finishes that turn.
- The admin console is English-only. Menu descriptions stay English in the Arabic UI (names are localised).
- No pagination in admin lists (the API returns the latest 100 conversations).
- The mock API is scripted keyword matching, not a model. It is only meant to make the UI clickable.

## Part of Foodies

[foodies-db](https://github.com/Mateeb11/foodies-db) → [foodies-core](https://github.com/Mateeb11/foodies-core) → [foodies-agent](https://github.com/Mateeb11/foodies-agent) → [foodies-web](https://github.com/Mateeb11/foodies-web). Each layer only talks to the next one.

**Start here:** the [foodies-agent README](https://github.com/Mateeb11/foodies-agent#start-here) has the overview, the Part 2 challenge, key decisions and eval results.
