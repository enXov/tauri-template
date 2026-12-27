---
name: release-audit
description: >-
  Run a thorough pre-release code, SolidJS 2.0 reactivity, i18n, performance,
  memory-leak, Rust backend, and full build/test audit for this cross-platform
  Tauri v2 template. Works across any coding agent.
---

# Release Audit

Use this workflow before tagging a release or merging major features. If your agent environment supports parallel subagents, split `src/` and `src-tauri/src/` into batches and audit them in parallel; otherwise inspect each area systematically.

## 1. Code & Architecture Audit Checklist

Inspect all files under `src/`, `src-tauri/src/`, `uno.config.ts`, `public/theme-init.js`, and `src-tauri/tauri*.conf.json` for concrete, verified issues:

1. **Placeholders & Leftover Comments**
   - Unresolved `TODO`, `FIXME`, or `HACK` comments.
   - Untouched template placeholders (`"My Tauri App"`, `"com.example.myapp"`) or untouched starter icons on a renamed app.
2. **i18n & RTL Coverage**
   - Hardcoded user-facing text in `.tsx` files not wrapped in `t()` from `~/i18n`.
   - Raw untranslated English error/warning sentences returned from Rust commands directly for UI display instead of structured error codes localized via `t()`.
   - Verify `src/i18n/index.tsx` preserves `DotKeys<Dictionary>` (avoiding `ReturnType<typeof flatten<Dictionary>>` type-check blowups) and updates both `lang` and `dir` for RTL locales.
3. **UI Stack & SolidJS 2.0 Reactivity (`.agents/rules/ui-stack.md`)**
   - Explicit `any` types or unhandled floating/misused promises.
   - Reading signals inside `createEffect`'s 2nd callback, inside `onSettled`, or synchronously at the top of a `<For>` item callback.
   - Destructuring Solid props or using removed Solid 1.x APIs (`splitProps`, `mergeProps`).
   - Synchronous signal writes inside `ResizeObserver` callbacks without `requestAnimationFrame`.
   - Active workspace/session state stored only inside an unmounting route component instead of a shared store or root provider.
   - Barrel imports from `~/lib` accidentally pulling unused libraries (such as `@formkit/auto-animate`) into the main entry bundle.
   - Plain `.ts` files holding UnoCSS utility strings missing from `uno.config.ts` `content.filesystem` / `content.pipeline.include`.
4. **Performance & Memory Leaks**
   - Missing teardown in `onCleanup()` / `onSettled()` return callbacks for `addEventListener`, timers, `requestAnimationFrame`, observers, `Worker`, `AudioContext`, `ImageBitmap.close()`, `URL.createObjectURL`, or async Tauri `listen()` handles.
   - Unbounded in-memory caches (`Map`/`Set`, undo history, Rust `tauri::State` maps never evicted).
   - High-frequency unthrottled `pointermove`/`scroll`/`input` signal writes or unvirtualized large lists.
   - Eager static imports of many locale dictionaries or heavy secondary screens inflating `dist/assets/index-*.js`.
5. **Rust Backend Safety & Efficiency**
   - Using raw `tokio::spawn` instead of `tauri::async_runtime`.
   - Blocking async command threads with heavy CPU work instead of `spawn_blocking`.
   - Unbounded `std::fs::read(...)` on large user files instead of streaming `BufReader`/`BufWriter` I/O or paginated IPC DTOs; confirm large/corrupted input tests exist in `cargo test` when handling user files or archives.
   - Leftover `dbg!()`, `println!()`, `todo!()`, `unsafe`, or production `.unwrap()`.

## 2. Automated Verification Gate

After fixing any findings from Step 1, run the full cross-platform gate:

```bash
pnpm check
```

*(In headless CI environments without Chrome or Microsoft Edge, run `pnpm check --skip-ui`.)*

`pnpm check` verifies:
1. `pnpm lint` (Biome)
2. `pnpm typecheck` (`tsc --noEmit`, must complete within 10s)
3. `pnpm test` (Vitest unit & i18n parity tests)
4. `pnpm test:ui` (headless Chrome/Edge Android + Desktop UI, SolidJS 2.0 diagnostics, layout/overflow/RTL/dialog bounds, and memory smoke gate)
5. `pnpm exec vite build` + entry bundle `dist/assets/index-*.js <= 500 kB`
6. `cargo fmt --check`
7. `cargo clippy --all-targets -- -D warnings`
8. `cargo test`
