# FalsifyCP

Run `npm ci` with Node 24 and use `npm run dev` for editing. For offline use, run `npm run build` followed by `npm start`. Visit the root once online and let the service worker install before disconnecting. Keep the same origin. Python runtime assets are bundled under public/py. Refresh these from the pinned pyodide package when upgrading.

## Workspace controls

Press Cmd+K or Ctrl+K for quick navigation and actions. Settings saves the editor font size, line wrapping and interface density per browser. The Studio console shows sample inputs and expected outputs. After Check samples it adds the actual output. The small-screen menu opens the same navigation and settings as the desktop rail.

## Walkthrough

1. Choose Weighted Job Scheduling. Review the problem and official samples. Separate multiple inputs and their matching answers with a line containing three hyphens in each field. Use Check samples to run the validator, intended solution and comparison. Separate additional existing inputs with a line containing three hyphens.
2. Analyze problem opens a seeded blueprint. Expand a candidate for its code and line diff. Review all programs before running. Validators read stdin and assert with messages. Generators print one test each and may use the supplied integer N for scale search. A custom checker defines check(raw, expected, actual) returning a boolean.
3. Run audit and select verdicts in the matrix. Sample failures are trivial. Inspect the highest reward candidate on overlapping jobs for a small counterexample.
4. View report and export ZIP. Run Array Sum for signed wrapping and singleton handling. Run Distinct Elements for the more expensive timeout search.

## Decision audit

- The requested TanStack Start and browser Python stack takes precedence over the attachment's native judge. Two workers reuse interpreters for speed. Fresh globals isolate ordinary scripts but module state, files and JavaScript access can persist. Workers do not safely contain hostile code or enforce memory caps. Use trusted code on an isolated origin. Review AI output.
- Reference correctness is assumed beyond the supplied samples. Token comparison ignores whitespace. Checker failures stop the audit. Invalid generated tests stay visible and are excluded from export. Kill rates count only nontrivial mutants, with the expanded suite including existing tests.
- Reduction targets each candidate's first valid failure. Count and group inference is heuristic. Up to 40 probes preserve the verdict, not necessarily the exact exception or a globally minimal witness. Timeout search needs a generator parameterized by N and assumes monotonic cost. Estimates vary by device.
- Browser storage retains drafts. Completed audit snapshots are retained in IndexedDB, up to eight per problem. Run history opens a saved specification without replacing the draft. Run again executes that specification with the current Python runtime. Random generators can produce different test inputs. Optional Cloud sync snapshots completed audits. A fresh browser loads the latest synced problems if connected. There is no merge or account separation.
- For a trusted private single workspace only, apply schema.sql to a compatible Lovable Cloud Postgres project and set server environment CLOUD_URL (project base URL), CLOUD_KEY (service role), LOVABLE_API_KEY and optionally LOVABLE_MODEL. Restart the server. No credentials are bundled. Server functions are unauthenticated. Restrict access before configuring secrets. Analysis sends the problem to Lovable when online for new or modified problems. Without a gateway, edit the blueprint manually. Cloud integration requires live verification.
- Next milestones are authentication, stricter isolation, richer input grammars and repeated timeout sampling. C++ remains out of scope.

Run `npm test` for reducer checks. Run `node review.mjs` against the same preview for the interaction regression suite. With the production preview running on 4199 and Chrome installed, `node smoke.mjs` reloads offline, runs all demos and downloads their exports into test-results/.

## Continuous integration and delivery

Use this directory as the repository root so GitHub can find [.github/workflows/delivery.yml](.github/workflows/delivery.yml). The [Dockerfile](Dockerfile) runs tests and builds the client and server with Node 24. The runtime executes as the unprivileged node user. The service listens on port 4199 in the container. The local Node process binds to loopback by default.

| Event | Verification | Delivery |
|---|---|---|
| Pull request, main branch push or manual run | Clean npm install, six unit tests, production build, Docker build, health check, offline Chromium tests and ZIP assertions | Browser screenshots and ZIP samples retained for seven days |
| Version tag such as v1.0.0 | Same verification on the tagged commit | Load the tested image and push version and commit SHA tags to GitHub Container Registry |

The publish job has package write access only on release tag pushes. It does not rebuild the tested image. The repository must permit package publication. A registry release does not roll out to a live host. No remote, credentials or hosting provider are assumed. Use a previous tested SHA image for rollback. If upgrading an already open tab, allow the service worker to update and reload again if the old interface is still visible.

### Local verification

Use separate terminals for the server and browser suite. Install Chrome locally, or set BROWSER_CHANNEL=chromium with Playwright Chromium installed. BASE_URL overrides the default http://127.0.0.1:4199/ for tests.

```sh
npm ci
npm run verify
npm start
```

```sh
npm run e2e
```

To run the same build through Docker, stop the local server first or map a different loopback port.

```sh
docker build -t falsifycp:local .
docker run --rm -p 127.0.0.1:4199:4199 falsifycp:local
```

The service exposes GET /healthz for liveness. The browser checks separately verify Python execution and offline reload. Keep this workspace private. Serve over HTTPS outside localhost for service worker support. No hosted deployment is part of these commands.

Vercel builds use Nitro's Vercel preset and write the offline service worker to Vercel's static output. Nitro is enabled only in Vercel builds, so local and Docker builds continue using the existing Node server output.

The workflow follows the [GitHub Node.js guide](https://docs.github.com/en/actions/tutorials/build-and-test-code/nodejs), [Playwright CI guide](https://playwright.dev/docs/ci) and [GitHub container publishing guide](https://docs.github.com/en/actions/tutorials/publish-packages/publish-docker-images).
