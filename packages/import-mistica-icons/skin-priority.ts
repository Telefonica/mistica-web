/** Higher specificity is matched first; the least specific available skin is the fallback.
 */
const SKIN_SPECIFICITY: Partial<Record<string, number>> = {
    telefonica: 1,
    vivo: 2,
    o2: 3,
    blau: 4,
    'vivo-evolution': 5,
};

const UNKNOWN_SKIN_SPECIFICITY = 100;

const sortSkins = (
    skins: Array<string>,
    onWarning: (warning: string) => void = console.warn
): Array<string> => {
    for (const skin of skins) {
        if (SKIN_SPECIFICITY[skin] === undefined) {
            onWarning(`Unknown icon skin "${skin}". Add it to SKIN_SPECIFICITY to define its priority.`);
        }
    }

    return [...skins].sort(
        (a, b) =>
            (SKIN_SPECIFICITY[b] ?? UNKNOWN_SKIN_SPECIFICITY) -
                (SKIN_SPECIFICITY[a] ?? UNKNOWN_SKIN_SPECIFICITY) ||
            b.length - a.length ||
            a.localeCompare(b, 'en')
    );
};

export default sortSkins;
