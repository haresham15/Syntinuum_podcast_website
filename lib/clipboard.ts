/**
 * Copies text via the Clipboard API with an execCommand fallback for restricted contexts.
 * Resolves `true` only when the copy actually succeeds.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.top = "0";
        ta.style.left = "0";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        try {
            ta.select();
            return document.execCommand("copy");
        } catch {
            return false;
        } finally {
            ta.remove();
        }
    }
}
