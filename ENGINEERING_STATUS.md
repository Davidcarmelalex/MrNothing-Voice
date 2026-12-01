# Mr Nothing Voice engineering status

Updated 2 December 2026 IST

**Weighted completion: 12%.**

| Phase | Weight | Earned | Evidence |
| --- | ---: | ---: | --- |
| Source audit and fork | 10% | 9% | Fork, frozen install, type checking, 8,102 workspace tests, lint checks and gateway smoke verified. Detailed dependency and external-service audit remains open. |
| Rebranding | 15% | 3% | Native product name, application IDs, launcher and splash artwork committed on the mobile identity branch. |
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
- Parallel type checking reached the initial memory limit. Serial type checking across 11 packages passed. The gateway built, and both development health checks returned HTTP 200. The initial test and lint run hit a read-only temp directory and the V8 heap limit. Workspace test retry passed 8,102 tests across 10 package suites with a writable temp directory. ESLint passed with a larger heap. The two remaining lint scripts passed after restoring Git metadata to the isolated baseline. Live media, push and agent pairing were outside the development smoke test.

## Deployment and release gates

- Intended endpoints: `voice.mrnothing.tech` and `voice-api.mrnothing.tech`. Neither resolved through the VPS resolver at inspection. Ports 80, 443 and 7881 already have listeners.
- Runtime dependencies under review include LiveKit, Deepgram, Cartesia, xAI, FCM, APNs and Twring-hosted defaults. New paid services require owner approval.
- Mobile identity branch: `engineering/mobile-identity`, commit `9bd946b091d4c648e489bd90f5629f4d5a456474`. Android and iOS production IDs are `tech.mrnothing.voice`. The 35 focused app-config and iOS release-script tests passed. Targeted formatting and Git diff checks passed.
- In-app branding, link schemes, config and CLI namespaces, hosted defaults, push provisioning, and the signed APK remain pending. App identity is distinct from Twring and will install as a separate app. APK checksum and upgrade proof are pending.
- Verify Hermes, Marcus, Agent Zero and Codex individually. Verify English and Malayalam calls, interruptions, reconnects, background ringing and agent selection on a device. Verify a spoken task obtains a durable ID and traceable execution and completion.
- No production services were restarted or reconfigured.
