/** Tiny syntax highlighter for code blocks: wraps tokens in <span class="tok-…">. Escapes everything else. */
const TOKENS =
    /((?<!:)\/\/[^\n]*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->)|(["'`])(?:\\.|(?!\2)[^\\\n])*\2|\b(const|let|var|function|return|import|export|from|default|class|extends|if|else|for|while|async|await|try|catch|new|this|typeof|void|public|private|string|number|boolean|any|unknown|never|null|undefined|true|false)\b|\b([a-zA-Z_$][\w$]*)(?=\()|\b(\d+(?:\.\d+)?)\b/g;
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export function highlight(code: string): string {
    let out = "";
    let last = 0;
    for (const m of code.matchAll(TOKENS)) {
        const at = m.index ?? 0;
        out += esc(code.slice(last, at));
        const kind = m[1] ? "comment" : m[2] ? "string" : m[3] ? "keyword" : m[4] ? "function" : "number";
        out += `<span class="tok-${kind}">${esc(m[0])}</span>`;
        last = at + m[0].length;
    }
    return out + esc(code.slice(last));
}
