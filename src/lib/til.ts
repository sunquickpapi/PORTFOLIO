/** Only these fields can be written; a line needs some text. */
export function cleanTil(body: unknown) {
    const b = (body || {}) as Record<string, unknown>;
    const text = typeof b.text === "string" ? b.text.trim() : "";
    const code = typeof b.code === "string" && b.code.trim() ? b.code.replace(/\s+$/, "") : null;
    const lang = typeof b.lang === "string" && b.lang.trim() ? b.lang.trim().toLowerCase() : null;
    const learned_on = typeof b.learned_on === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.learned_on) ? b.learned_on : undefined;
    return { text, code, lang, ...(learned_on ? { learned_on } : {}) };
}
