# @houzs-it/auth

The Houzs session pass and the access checks built on it, shared by the Houzs ERP and the Houzs TMS so the two never disagree.

## Install

From the file attached to each GitHub Release. The repo is public, so no token is needed.

```json
"@houzs-it/auth": "https://github.com/Houzs-IT/auth/releases/download/v0.2.0/houzs-it-auth-0.2.0.tgz"
```

`dist/` is not in Git, so installing from a Git tag gives a package with nothing to run.

## What it holds

| Area | Exports |
| --- | --- |
| Signed tokens (`hst1.`) | `signSessionToken`, `verifySessionToken`, `SESSION_TOKEN_PREFIX` |
| Sign-out list in Workers KV | `sessionIdFor`, `revokeSession`, `revokeUser`, `passIsRevoked`, `REVOKE_TTL_SECONDS`. Checking needs only a `RevocationReader` (get); recording a sign-out needs a `RevocationStore` (get and put), which only the ERP uses |
| Session pass | `checkPass` (signed, current, version, own login token, not revoked), `PassRefusal` |
| Access rules | `isSalesCohort`, `hasScmUmbrella`, `scmAreaEnforced`, `hasPositionCapability`, `areaMeets`, `AccessLevel`, `PositionCohort`, `PositionCapability` |

Each system keeps its own rules on top: which pass fields it reads and which pages or endpoints need which access.

## Release

1. Change `src/` and bump `version` in `package.json` in the same PR.
2. After the PR is merged, tag `main` as `v<version>`. The Release workflow builds the package and attaches it to a GitHub Release. It fails when the tag does not match the version.
3. Change the version in the install link in the ERP and the TMS, each in its own PR.

## Checks

```
npm run typecheck
npm run lint
npm test
npm run test:rules
npm run check:size
npm run check:package
```
