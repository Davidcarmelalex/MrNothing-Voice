# Mr Nothing Voice engineering status

Updated 2 December 2026 IST

| Phase | Weight | Earned | Evidence |
| --- | ---: | ---: | --- |
| Source audit and fork | 10% | 6% | Upstream and licenses verified. Fork created. Frozen install passed. Baseline checks running. |
| Rebranding | 15% | 0% | Pending baseline gate. |
| Independent infrastructure | 20% | 0% | Host and DNS inspected. Deployment pending. |
| Agent integration | 20% | 0% | Connector and adapter inventory started. Pairing pending for all four agents. |
| Mobile application | 15% | 0% | Upstream Expo configuration inspected. Signed build and iOS configuration pending. |
| Security and functional verification | 15% | 0% | Production acceptance tests pending. |
| Final delivery | 5% | 0% | APK checksum and Telegram delivery pending. |

## Source and baseline

- Upstream: https://github.com/saasagelabs/twring
- Public fork: https://github.com/Davidcarmelalex/MrNothing-Voice
- Pinned upstream: `96159e9a82bc10aa28f605b5dd2a7d43e1841d97`. Upstream is recorded as the fork parent and as the checkout's `upstream` remote.
- Components include the Expo app, gateway, relay, computer connector, website, self-host kit, Supabase migrations, Hermes plugin, agent skill, adapter package, shared contracts and push package.
- `LICENSING.md` identifies the AGPL-3.0-only paths, Apache-2.0 components and SIL OFL fonts. Preserve notices, provide corresponding-source access for covered modified network services, and replace Twring product marks in distributed builds.
- The frozen install passed across 12 workspaces with Node 24.22.3 and pnpm 11.17.0.
- The first verification run reached its isolated 4 GiB memory cap during parallel type checking. Serial retry runs type checks, lint, tests and the gateway build and smoke test under a restricted account.

## Deployment and release gates

- Intended endpoints: `voice.mrnothing.tech` and `voice-api.mrnothing.tech`. Neither resolved through the VPS resolver at inspection. Ports 80, 443 and 7881 already have listeners.
- Runtime dependencies under review include LiveKit, Deepgram, Cartesia, xAI, FCM, APNs and Twring-hosted defaults. New paid services require owner approval.
- Intended Android application ID: `tech.mrnothing.voice`. Signed APK, SHA-256 checksum and upgrade proof are pending.
- Verify Hermes, Marcus, Agent Zero and Codex individually. Verify English and Malayalam calls, interruptions, reconnects, background ringing and agent selection on a device. Verify a spoken task obtains a durable ID and traceable execution and completion.
- No production services were restarted or reconfigured.
