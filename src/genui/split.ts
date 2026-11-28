/**
 * Split an assistant message into its Markdown prose and the OpenUI program in the first
 * ```openui-lang (or ```openui) fence. While streaming, an unclosed fence is already the program
 * (the OpenUI parser auto-closes it). Text after the closing fence is kept as Markdown.
 */
export function split(content: string): { markdown: string; program: string | null } {
  const open = /```openui(?:-lang)?[^\S\n]*\n/.exec(content);
  if (!open) {
    // Hide a fence opener that is still arriving ("```open…") so it never flashes as text.
    const partial = /```[a-z-]*$/.exec(content);
    if (partial && partial[0].length > 3 && "```openui-lang".startsWith(partial[0])) {
      return { markdown: content.slice(0, partial.index).trimEnd(), program: null };
    }
    return { markdown: content, program: null };
  }
  const before = content.slice(0, open.index);
  const rest = content.slice(open.index + open[0].length);
  const close = /(^|\n)```[^\S\n]*(\n|$)/.exec(rest);
  if (!close) return { markdown: before.trimEnd(), program: rest.trim() || null };
  const program = rest.slice(0, close.index).trim();
  const after = rest.slice(close.index + close[0].length);
  const markdown = [before.trimEnd(), after.trim()].filter(Boolean).join("\n\n");
  return { markdown, program: program || null };
}

/**
 * Plain-text prose of a (possibly truncated) message excerpt for lists such as the admin Feedback page:
 * the OpenUI program and any cut-off fence are dropped, Markdown marks removed. "[cards]" when the
 * message was only components.
 */
export function excerptProse(excerpt: string): string {
  const { markdown } = split(excerpt);
  const fence = markdown.indexOf("```"); // a fence cut off by the excerpt length ("```openui-la…")
  const prose = (fence >= 0 ? markdown.slice(0, fence) : markdown).replace(/[*_`#]/g, "").trim();
  return prose || "[cards]";
}
