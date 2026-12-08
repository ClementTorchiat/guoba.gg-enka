import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SRC_DATA_DIR = path.join(__dirname, '..', 'src', 'data');

const ENKA_BASE = 'https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/gi';

async function fetchJson(filename) {
    const url = `${ENKA_BASE}/${filename}`;
    console.log(`Téléchargement de ${url}...`);
    const res = await fetch(url);
    if (!res.ok) {
        throw new Error(`Erreur HTTP ${res.status} lors du téléchargement de ${filename}`);
    }
    return res.json();
}

async function run() {
    if (!fs.existsSync(SRC_DATA_DIR)) {
        fs.mkdirSync(SRC_DATA_DIR, { recursive: true });
    }

    const [avatarsRaw, relicsRaw, weaponsRaw] = await Promise.all([
        fetchJson('avatars.json'),
        fetchJson('relics.json'),
        fetchJson('weapons.json')
    ]);

    // 1. Mini-snapshot avatars (uniquement les champs lus par enkaParser.ts et characters.ts)
    const avatarsMin = {};
    for (const [id, info] of Object.entries(avatarsRaw || {})) {
        if (!info || typeof info !== 'object') continue;
        const entry = {};
        if (info.SideIconName) entry.SideIconName = info.SideIconName;
        if (info.IconName || info.iconName) entry.IconName = info.IconName || info.iconName;
        if (info.Element) entry.Element = info.Element;
        if (info.WeaponType) entry.WeaponType = info.WeaponType;
        if (info.NameTextMapHash !== undefined) entry.NameTextMapHash = info.NameTextMapHash;
        if (Object.keys(entry).length > 0) {
            avatarsMin[id] = entry;
        }
    }

    // 2. Mini-snapshot reliques : { iconClean -> String(SetNameTextMapHash) }
    const relicsMin = {};
    if (relicsRaw && relicsRaw.Items && relicsRaw.Sets) {
        for (const item of Object.values(relicsRaw.Items)) {
            if (item && item.Icon && item.SetId && relicsRaw.Sets[item.SetId]) {
                const iconName = String(item.Icon).split('/').pop().replace('.png', '');
                const nameHash = relicsRaw.Sets[item.SetId].Name;
                if (iconName && nameHash !== undefined) {
                    relicsMin[iconName] = String(nameHash);
                }
            }
        }
    }

    // 3. Mini-snapshot armes : { iconClean -> String(NameTextMapHash) } et { iconClean -> String(weaponId) }
    const weaponsMin = {};
    const weaponIds = {};
    for (const [id, w] of Object.entries(weaponsRaw || {})) {
        if (w && w.Icon) {
            const iconClean = String(w.Icon).split('/').pop().replace('.png', '').replace(/_Awaken$/, '');
            if (iconClean) {
                if (w.NameTextMapHash !== undefined) {
                    weaponsMin[iconClean] = String(w.NameTextMapHash);
                }
                if (id) {
                    weaponIds[iconClean] = String(id);
                }
            }
        }
    }

    const writeSnapshot = (name, data) => {
        const outPath = path.join(SRC_DATA_DIR, name);
        fs.writeFileSync(outPath, JSON.stringify(data));
        const kb = (Buffer.byteLength(JSON.stringify(data), 'utf8') / 1024).toFixed(1);
        console.log(`✅ ${name} généré (${Object.keys(data).length} entrées, ${kb} Ko)`);
    };

    writeSnapshot('enka_avatars_min.json', avatarsMin);
    writeSnapshot('enka_relics_min.json', relicsMin);
    writeSnapshot('enka_weapons_min.json', weaponsMin);
    writeSnapshot('enka_weapon_ids.json', weaponIds);
}

run().catch(err => {
    console.error('❌ Échec de mise à jour des snapshots Enka :', err);
    process.exit(1);
});
