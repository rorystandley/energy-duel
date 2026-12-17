# CrazyGames distribution

## Build and submit

Run `npm ci`, `npm test`, `npm run build:all`, and `npm run validate:platforms`. The four builds are `dist/standalone`, `dist/wavedash`, `dist/itch`, and `dist/crazygames`. `wavedash.toml` points to `dist/wavedash`. Zip the **contents** of `dist/crazygames` so `index.html` is at the archive root. Upload covers, two preview videos, and the fields in `release/crazygames/listing.md` separately.

The default CrazyGames build is for Basic Launch and never requests ads. It uses the official HTML5 v3 SDK for gameplay events, audio settings and progress storage. Set the portal's Progress Save option to **Data Module**; otherwise that SDK module can fail in the CrazyGames preview. Basic Launch has no monetisation or revenue share. If invited to Full Launch, run `npm run build:crazygames:full` and rerun QA in the portal before uploading that build. It requests midgame ads only between completed rounds and resumes play after an error or unfilled request. No rewarded ad button is shown because Energy Duel does not have a suitable optional reward.

The adapter selection is a Vite alias from `@platform` to one of `src/platform/{standalone,itch,wavedash-host,crazygames}.ts`. Gameplay calls the small `GamePlatform` interface for host lifecycle, saves, leaderboards and ads. Standalone and itch use the guest adapter; Wavedash retains its SDK and cloud/achievement/leaderboard behaviour. CrazyGames uses its Data module for all game state storage and has no Wavedash SDK dependency. Add a new host by implementing `GamePlatform` and adding a build target in `vite.config.ts`; keep gameplay rules in `src/game` independent of host SDKs.

## Requirements checked on 17 December 2026

- CrazyGames permits already published games if the developer owns distribution rights. Basic Launch lasts 7–21 days with ads disabled; Full Launch follows CrazyGames selection and requires SDK integration and QA. [FAQ](https://docs.crazygames.com/faq/), [launch guide](https://docs.crazygames.com/)
- Basic size limit: 250 MB total, 1,500 files, 50 MB initial load (20 MB for mobile homepage). The submitted package uses relative paths and is about 1.8 MB across 5 files. [Technical requirements](https://docs.crazygames.com/requirements/technical/)
- Covers must be 1920×1080, 800×1200 and 800×800. Two silent preview videos are required in landscape and portrait, at most 20 seconds and 50 MB. [Cover requirements](https://docs.crazygames.com/requirements/game-covers/)
- No external ads in Basic Launch; Full Launch ads may only use the CrazyGames SDK. Video ads must not interrupt play, and audio must mute only when an ad starts. The game continues on `adError`. [Ad requirements](https://docs.crazygames.com/requirements/ads/)
- The Wavedash developer agreement is nonexclusive but bars distributing a build containing Wavedash SDK components through other channels. The CrazyGames bundle validator checks for those components. [Wavedash agreement](https://wavedash.com/developer-agreement/)
- CrazyGames' standard licence is nonexclusive; an optional exclusivity arrangement would conflict with the current Wavedash/itch distribution. Do not opt in without a separate decision. [Developer terms](https://files.crazygames.com/documents/developer_terms_20250818.pdf)
- The existing background track is credited to Suno. Commercial rights depend on the plan at creation time; no evidence of that plan is in this repository. The CrazyGames build omits it. [Suno commercial-use guidance](https://help.suno.com/en/articles/2410177)

## Local validation

`npm test`: 22 files, 278 tests passed in the staged source snapshot, including CrazyGames SDK init, lifecycle, Basic Launch ad-free mode, Full Launch finished/unfilled ad callbacks, audio restoration, and SDK failure. `npm run build:all` and `npm run validate:platforms` passed. Playwright Chrome on localhost loaded the CrazyGames v3 SDK in its local environment, entered gameplay, completed rounds and persisted a save through SDK Data. A reload read that save. The 390×844 emulated mobile view rendered playable controls. Local standalone, Wavedash and itch builds rendered a canvas without console errors; live hosted Wavedash/itch uploads were not changed. After the favicon fix the CrazyGames local console had zero errors. The preview videos were captured from local gameplay; dimensions, silence and duration were verified with `ffprobe`.

Local SDK tests do not prove live ad fill, CrazyGames account migration, Safari/iOS behaviour, Chromebook performance, or portal acceptance. The CrazyGames Developer Portal showed a **Log in** button, so its preview/QA tool and listing upload were inaccessible in this session. Run those checks after account access is available, including Basic Launch with disabled ads and a Full Launch candidate with ad success, unfilled, AdBlock and audio settings.

## Catalogue migration

The public `@buzzthetowerstudios` Wavedash profile listed three games on 17 December 2026: [Energy Duel](https://wavedash.com/games/energy-duel), [Drift Syndicate](https://wavedash.com/games/drift-syndicate), and [VOID ASSAULT](https://wavedash.com/games/void-assault). Energy Duel is the pilot. Drift Syndicate already has separate Wavedash/itch builds and a `src/platform` boundary; adapt that boundary and test its touch controls, pause and ads between races. VOID ASSAULT has a client Wavedash build and multiplayer origins/backend requirements; assess server cost, room flow, device support and rights before adapting its larger stack. Confirm both games' music and art licences individually.

No separate browser game factory repository was present among the local projects or the `rorystandley` GitHub repository list. This pilot provides the reusable build and adapter pattern for a future shared factory; the remaining games have not been migrated or submitted. Keep the adapter API small and extract it into a shared package only after a second game needs the same code.
