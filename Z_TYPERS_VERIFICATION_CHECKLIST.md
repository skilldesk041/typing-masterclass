# Local completion checklist

- [x] Install Firebase CLI, Playwright, rules test packages and locked Functions dependencies.
- [x] Route test-mode Auth, Functions and Firestore to the isolated demo project.
- [x] Verify Auth and Functions startup and the Live Arena server-clock request in Chromium. One Playwright smoke test passes.
- [x] Add timestamp dry run and normalization tests. Three unit cases pass.
- [ ] Verify migration, Firestore rules and both finalizers with persisted emulator data. The official Firestore JAR download returns HTTP 403 with a location restriction. A supported local emulator JAR is required.
- [ ] Complete Event and Playground lifecycle, presence diagnostics, finalized telemetry history, winner integration and every analytics tab.
- [ ] Run both multi-browser competition workflows and measure drift and Firebase operations.
- [ ] Resolve all lint findings and pass mandatory quality checks.
- [ ] Obtain explicit release approval after verification.
