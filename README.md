# melon-chat

Real-time chat rooms. A pnpm monorepo with two Cloudflare Workers:

| Package                      | What                                                                                                                                           |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| [`apps/web`](./apps/web)     | Nuxt 4 app (Tailwind CSS 4, Reka UI), deployed as the `melon-chat` Worker                                                                      |
| [`apps/party`](./apps/party) | [PartyServer](https://github.com/cloudflare/partykit/tree/main/packages/partyserver) Durable Object, deployed as the `melon-chat-party` Worker |

The browser connects to the party worker over a WebSocket with [`partysocket`](https://www.npmjs.com/package/partysocket). Messages are validated with zod schemas in [`apps/party/src/events.ts`](./apps/party/src/events.ts), which the web app imports as `@melon-chat/party/events`.

Each room has a hibernating Durable Object. It tracks profiles for connected sockets and broadcasts messages live. The browser saves your display name locally. There is no server-side message history to migrate from hosted PartyKit.

## Setup

Use Node 24.15 or later in the 24.x line (see `.nvmrc`) and pnpm (the version is pinned in `package.json`; run `corepack enable` if needed).

```bash
pnpm install
```

## Development

```bash
pnpm dev
```

This starts both apps:

- Nuxt on http://localhost:3000
- the party worker (`wrangler dev`) on http://localhost:1999

The web app connects to `localhost:1999` unless `NUXT_PUBLIC_PARTY` is set. Open the Nuxt URL, then copy the room link into a second tab to try live chat.

## Checks

```bash
pnpm lint
pnpm typecheck
pnpm format:check   # or `pnpm format` to fix
pnpm build
```

`pnpm install` generates the Worker types. After changing `apps/party/wrangler.jsonc` bindings, regenerate them with `pnpm --filter @melon-chat/party cf-typegen`.

## Deployment

Both workers deploy to your Cloudflare account with `wrangler`. The root `vercel.json` disables automatic Git deployments from the previous Vercel integration.

### GitHub Actions

Pull requests run checks and Wrangler dry runs. Pushes to `main` run those checks and then deploy the party worker followed by the web worker. Configure the repository under Settings → Secrets and variables → Actions before merging:

- Secrets: `CLOUDFLARE_API_TOKEN` (the "Edit Cloudflare Workers" template works) and `CLOUDFLARE_ACCOUNT_ID`
- Variable: `NUXT_PUBLIC_PARTY`, the party worker host, e.g. `melon-chat-party.<your-subdomain>.workers.dev`

The party host is baked into the web build, so `NUXT_PUBLIC_PARTY` must be set when building.

### Manually

```bash
pnpm --filter @melon-chat/party exec wrangler login
pnpm --filter @melon-chat/party run deploy
# Replace the example host with the hostname printed by the previous command.
NUXT_PUBLIC_PARTY=melon-chat-party.example.workers.dev pnpm --filter @melon-chat/web run deploy
```

With `NUXT_PUBLIC_PARTY` exported, `pnpm run deploy` deploys both workers. `pnpm deploy` is a different, built-in pnpm command.

To preview the production web build locally in the Workers runtime: `pnpm --filter @melon-chat/web preview`.

---

Checkpoint 0 - message parity with mediasoup

- [ ] data struct
- [ ]
- [ ] parsing JSON
- [ ] responsive
