# Skapet

Planlegg ukens middager, se hva som er i kjøleskapet, og få en handleliste med akkurat det som mangler.

## Kom i gang

Krever Node 24+, pnpm 12 og Docker.

```sh
pnpm install
cp .env.example .env
pnpm db:up
pnpm dev
```

Appen kjører på http://localhost:5173.

## Tester

```sh
pnpm test        # enhetstester (Vitest)
pnpm test:e2e    # ende-til-ende (Playwright, mobil-viewport)
```

Første gang: `pnpm exec playwright install chromium`.

Se [CLAUDE.md](CLAUDE.md) for arkitektur og konvensjoner.
