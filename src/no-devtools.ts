// Must be imported before anything that loads @openuidev/react-lang: it stops the OpenUI dev-only
// inspector widget from auto-mounting over the chat (remove this import to get the widget back).
(globalThis as Record<symbol, unknown>)[Symbol.for("openui.devtools.autoMount")] = true;
