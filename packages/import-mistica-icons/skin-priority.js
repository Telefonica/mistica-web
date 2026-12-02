/** Higher specificity is matched first; the least specific available skin is the fallback.
 * @type {{[skin: string]: number}}
 */
const SKIN_SPECIFICITY = {
    telefonica: 1,
    vivo: 2,
    o2: 3,
    blau: 4,
    'vivo-evolution': 5,
};

const UNKNOWN_SKIN_SPECIFICITY = 100;

/**
 * @param {string[]} skins
 * @param {(warning: string) => void} onWarning
 */
const sortSkins = (skins, onWarning = console.warn) => {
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

module.exports = sortSkins;
