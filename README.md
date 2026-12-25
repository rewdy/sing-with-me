# Sing with Me

100% choir practicing tool. Upload a music xml file, then use the player to play the music, isolate your part, speed up/slow down, and sing along.

No account, no credit card, just upload and sing. Try it today!

## Music engine proof of concept

Run `pnpm install --frozen-lockfile` and `pnpm dev`, then open the local address printed by Vite. Use **Load test score** or upload a MusicXML/MXL file. The latest successfully loaded score and its practice settings are saved in IndexedDB.

Run `pnpm test`, `pnpm exec playwright install chromium webkit`, `pnpm test:e2e`, and `pnpm build` to validate the prototype. See [validation findings](docs/validation.md) for engine decisions and compatibility results.
