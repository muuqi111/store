# @muuqi/ui

Shared muuqi design system components. **Empty on purpose.**

The store's components (`Icon`, `Badge`, `AppCard`, `Navbar`, `Footer`) and the
design tokens live in `apps/store/src` today. They move here when a second app
needs them, so the shared API is shaped by two real call sites rather than
guessed from one.

When that happens, the tokens (`apps/store/src/styles/tokens/`) should come first:
they are the part every app needs and the part with no framework opinion in it.
