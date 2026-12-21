# @houzs-it/auth

The Houzs session pass and the access checks built on it, shared by the Houzs ERP and the Houzs TMS so the two never disagree.

## Install

By tag, as with `@houzs-it/egress-tracking`. The repo is public, so no token is needed.

```json
"@houzs-it/auth": "github:Houzs-IT/auth#v0.1.0"
```

## What it holds

| Area | Exports |
| --- | --- |
| Signed tokens (`hst1.`) | `signSessionToken`, `verifySessionToken`, `SESSION_TOKEN_PREFIX` |
| Sign-out list in Workers KV | `sessionIdFor`, `revokeSession`, `revokeUser`, `passIsRevoked`, `REVOKE_TTL_SECONDS` |
| Session pass | `checkPass` (signed, current, version, own login token, not revoked), `PassRefusal` |
| Access rules | `isSalesCohort`, `hasScmUmbrella`, `scmAreaEnforced`, `hasPositionCapability`, `areaMeets`, `AccessLevel`, `PositionCohort`, `PositionCapability` |

Each system keeps its own rules on top: which pass fields it reads and which pages or endpoints need which access.

## Release

1. Change `src/`, run `npm run build`, and commit `dist/` with it. CI fails when `dist/` does not match `src/`.
2. Bump `version` in `package.json` in the same PR.
3. After the PR is merged, tag `main` as `v<version>`. CI checks the tag matches the version.
4. Bump the tag in the ERP and the TMS, each in its own PR.

## Checks

```
npm run typecheck
npm run lint
npm test
npm run test:rules
npm run check:size
```
