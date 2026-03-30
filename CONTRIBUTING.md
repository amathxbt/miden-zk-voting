# Contributing to MidenVote

Thank you for your interest in contributing! Here's how to get started.

## Development Setup

```bash
git clone https://github.com/amathxbt/miden-zk-voting.git
cd miden-zk-voting
npm install
npm run dev
```

## Branch Naming

- `feat/` — new features
- `fix/` — bug fixes
- `docs/` — documentation
- `refactor/` — code refactoring

## Pull Requests

1. Fork and create a branch from `main`
2. Ensure `npm run typecheck` and `npm run lint` pass
3. Write clear PR descriptions
4. Reference related issues

## Roadmap / Good First Issues

- [ ] Integrate real `@miden-sdk/miden-sdk` WASM bindings
- [ ] Compile `miden-zk-primitives` to WASM web worker
- [ ] Add real poll contract MASM code
- [ ] Add WalletConnect v2 support
- [ ] Add Merkle tree voter allowlists
- [ ] Add delegation voting
- [ ] Dark/light theme toggle
- [ ] Mobile-optimized vote flow
- [ ] E2E tests with Playwright

## License

By contributing, you agree your contributions will be licensed under MIT.
