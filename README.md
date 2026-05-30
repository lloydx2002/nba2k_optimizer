# Build Lab (Unofficial)

SvelteKit app for planning **NBA 2K26-style MyPLAYER builds** (attributes, badges, and basic appearance) with local save support.

This is an **unofficial fan project** and is **not affiliated with 2K or the NBA**.

## Development

```bash
cd /var/www/apps/nba2k
npm install
npm run dev
```

## Dependency safety policy (14-day rule)

This repo enforces a **minimum age of 14 days** for **direct** npm dependencies (including devDependencies).

- The project uses **pinned exact versions** (no `^` / `~`) in `package.json`.
- `npm install` runs a preinstall check that **fails** if any direct dependency **version publish time** is **newer than 14 days**.

Run the check manually:

```bash
npm run deps:age-check
```

### Optional stricter mode

If you truly want to block any package that has been **updated at all** in the last 14 days (regardless of which version you pin), run:

```bash
DEP_AGE_STRICT_MODIFIED=1 npm run deps:age-check
```

Note: this is often too strict for modern frontend tooling (many packages publish frequently).

## Checks

```bash
npm run check
npm test
```

## Data

The current patch data is a draft JSON file:

- `/var/www/apps/nba2k/src/lib/data/2k26-launch.json`

Replace the placeholder numbers and lists with your real 2K26 rules as you collect them.

# sv

Everything you need to build a Svelte project, powered by [`sv`](https://github.com/sveltejs/cli).

## Creating a project

If you're seeing this, you've probably already done this step. Congrats!

```sh
# create a new project
npx sv create my-app
```

To recreate this project with the same configuration:

```sh
# recreate this project
npx sv@0.15.3 create --template minimal --types ts --add tailwindcss="plugins:none" vitest="usages:unit" sveltekit-adapter="adapter:auto" --install npm .
```

## Developing

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```sh
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```

## Building

To create a production version of your app:

```sh
npm run build
```

You can preview the production build with `npm run preview`.

> To deploy your app, you may need to install an [adapter](https://svelte.dev/docs/kit/adapters) for your target environment.
