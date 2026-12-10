/** Serialize for a <script type="application/ld+json">. Escapes "<" so content cannot close the tag. */
export function jsonLdString(data: unknown): string {
    return JSON.stringify(data).replace(/</g, "\\u003c");
}
