import SET_NAME_MAPPING from '../data/set_name_mapping.json';
import locsData from '../../locs.json';
import MIN_AVATARS from '../data/enka_avatars_min.json';
import MIN_RELICS from '../data/enka_relics_min.json';

const PROP_MAP: Record<string, string> = {
    "FIGHT_PROP_HP": "hp",
    "FIGHT_PROP_HP_PERCENT": "hp_",
    "FIGHT_PROP_ATTACK": "atk",
    "FIGHT_PROP_ATTACK_PERCENT": "atk_",
    "FIGHT_PROP_DEFENSE": "def",
    "FIGHT_PROP_DEFENSE_PERCENT": "def_",
    "FIGHT_PROP_CRITICAL": "critRate_",
    "FIGHT_PROP_CRITICAL_HURT": "critDMG_",
    "FIGHT_PROP_CHARGE_EFFICIENCY": "enerRech_",
    "FIGHT_PROP_ELEMENT_MASTERY": "eleMas",
    "FIGHT_PROP_HEAL_ADD": "heal_",
    "FIGHT_PROP_PHYSICAL_ADD_HURT": "physical_dmg_",
    "FIGHT_PROP_FIRE_ADD_HURT": "pyro_dmg_",
    "FIGHT_PROP_ELEC_ADD_HURT": "electro_dmg_",
    "FIGHT_PROP_WATER_ADD_HURT": "hydro_dmg_",
    "FIGHT_PROP_WIND_ADD_HURT": "anemo_dmg_",
    "FIGHT_PROP_ICE_ADD_HURT": "cryo_dmg_",
    "FIGHT_PROP_ROCK_ADD_HURT": "geo_dmg_",
    "FIGHT_PROP_GRASS_ADD_HURT": "dendro_dmg_"
};

const ENKA_STORE_BASE = 'https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/gi';

let cachedAvatars: Record<string, any> | null = null;
let avatarsFallbackFetched = false;
let HASH_TO_KEY: Record<string, string> = {};
let ICON_TO_NAME_HASH: Record<string, string> = {};
let relicsFallbackFetched = false;

export async function fetchGithubEnkaJson(filename: string): Promise<any> {
    const url = `${ENKA_STORE_BASE}/${filename}`;
    const edgeCache = (typeof caches !== 'undefined' && (caches as any).default) ? (caches as any).default : null;
    const cacheKey = new Request(url);

    if (edgeCache) {
        try {
            const cached = await edgeCache.match(cacheKey);
            if (cached) return await cached.json();
        } catch (_) { }
    }

    const res = await fetch(url);
    if (!res.ok) {
        throw new Error(`Impossible de charger ${filename} depuis GitHub (${res.status})`);
    }
    const json = await res.json();

    if (edgeCache) {
        try {
            const responseToCache = new Response(JSON.stringify(json), {
                headers: {
                    'Content-Type': 'application/json',
                    'Cache-Control': 'public, max-age=3600'
                }
            });
            await edgeCache.put(cacheKey, responseToCache);
        } catch (_) { }
    }

    return json;
}

export async function getEnkaAvatars(forceFallback = false) {
    if (!cachedAvatars) {
        cachedAvatars = { ...(MIN_AVATARS as Record<string, any>) };
    }

    if ((Object.keys(cachedAvatars).length === 0 || forceFallback) && !avatarsFallbackFetched) {
        avatarsFallbackFetched = true;
        try {
            const remoteAvatars = await fetchGithubEnkaJson('avatars.json');
            cachedAvatars = { ...cachedAvatars, ...remoteAvatars };
        } catch (err) {
            console.warn('[enkaParser] Fallback GitHub avatars.json échoué:', err);
        }
    }

    return cachedAvatars;
}

export async function getIconToNameHash(forceFallback = false) {
    if (Object.keys(ICON_TO_NAME_HASH).length === 0) {
        ICON_TO_NAME_HASH = { ...(MIN_RELICS as Record<string, string>) };
    }

    if ((Object.keys(ICON_TO_NAME_HASH).length === 0 || forceFallback) && !relicsFallbackFetched) {
        relicsFallbackFetched = true;
        try {
            const relics = await fetchGithubEnkaJson('relics.json');
            if (relics && relics.Items && relics.Sets) {
                Object.values(relics.Items).forEach((item: any) => {
                    if (item.Icon && item.SetId && relics.Sets[item.SetId]) {
                        const iconName = String(item.Icon).split('/').pop()?.replace('.png', '');
                        const nameHash = relics.Sets[item.SetId].Name;
                        if (iconName && nameHash !== undefined) {
                            ICON_TO_NAME_HASH[iconName] = String(nameHash);
                        }
                    }
                });
            }
        } catch (err) {
            console.warn('[enkaParser] Fallback GitHub relics.json échoué:', err);
        }
    }

    return ICON_TO_NAME_HASH;
}

function getLocFr(): Record<string, string> {
    return ((locsData as any)?.fr || {}) as Record<string, string>;
}

async function getHashToKey() {
    if (Object.keys(HASH_TO_KEY).length === 0) {
        const frLoc = getLocFr();
        for (const [hash, nom] of Object.entries(frLoc)) {
            if ((SET_NAME_MAPPING as any)[nom as string]) {
                HASH_TO_KEY[hash] = (SET_NAME_MAPPING as any)[nom as string];
            }
        }
    }
    return HASH_TO_KEY;
}

/**
 * Transforme le JSON brut d'Enka en un tableau d'objets persos prêts pour scoring.js
 */
export async function parseEnkaData(enkaRawData: any) {
    if (!enkaRawData || !enkaRawData.avatarInfoList) {
        return [];
    }

    let avatarsDb = await getEnkaAvatars();
    const hashToKeyDb = await getHashToKey();
    let iconToNameHashDb = await getIconToNameHash();

    // Si un personnage ou une relique est absent(e) du mini-snapshot local, déclenche le fallback GitHub une seule fois
    const hasMissingAvatar = !avatarsFallbackFetched && enkaRawData.avatarInfoList.some((avatar: any) => {
        const avatarId = String(avatar.avatarId);
        let infoKey = avatarId;
        if (["10000005", "10000007", "10000117", "10000118"].includes(avatarId) && avatar.skillDepotId) {
            infoKey = `${avatarId}-${avatar.skillDepotId}`;
        }
        return !avatarsDb[infoKey] && !avatarsDb[avatarId];
    });
    if (hasMissingAvatar) {
        avatarsDb = await getEnkaAvatars(true);
    }

    const hasMissingRelicIcon = !relicsFallbackFetched && enkaRawData.avatarInfoList.some((avatar: any) =>
        (avatar.equipList || []).some((equip: any) => {
            if (equip?.flat?.itemType !== "ITEM_RELIQUARY" || !equip.flat.icon) return false;
            const iconClean = String(equip.flat.icon).replace('.png', '');
            return !iconToNameHashDb[iconClean];
        })
    );
    if (hasMissingRelicIcon) {
        iconToNameHashDb = await getIconToNameHash(true);
    }

    const persos = enkaRawData.avatarInfoList.map((avatar: any) => {
        // Enka stocke le taux critique total du perso à l'index "20"
        const totalCritRate = (avatar.fightPropMap && avatar.fightPropMap["20"]) 
            ? avatar.fightPropMap["20"] * 100 
            : 5.0;

        // Trouver le nom propre du personnage
        const avatarId = String(avatar.avatarId);
        let infoKey = avatarId;
        if (["10000005", "10000007", "10000117", "10000118"].includes(avatarId) && avatar.skillDepotId) {
            const compoundKey = `${avatarId}-${avatar.skillDepotId}`;
            if (avatarsDb[compoundKey]) infoKey = compoundKey;
        }
        const avatarInfo = avatarsDb[infoKey] || {};
        const iconNameRaw = avatarInfo.SideIconName || avatarInfo.iconName || avatarInfo.IconName || "";
        const clean = iconNameRaw.replace(/\.png$/i, "");
        let nom = clean.split('_').pop() || "Unknown";

        if (["10000117", "10000118"].includes(avatarId)) {
            nom = "Manekin";
        } else if (["10000005", "10000007"].includes(avatarId)) {
            const elemKey = avatarInfo.Element || "Wind";
            const elemMap: Record<string, string> = {
                Wind: "Anemo",
                Rock: "Geo",
                Electric: "Electro",
                Grass: "Dendro",
                Water: "Hydro",
                Fire: "Pyro",
                Ice: "Cryo"
            };
            const suffix = elemMap[elemKey] || "Anemo";
            nom = `Traveler_${suffix}`;
        }

        const artefacts: any[] = [];
        let equippedWeapon: any = null;
        
        // On récupère les artéfacts et l'arme dans l'equipList
        const equips = avatar.equipList || [];
        equips.forEach((equip: any) => {
            if (equip.flat && equip.flat.itemType === "ITEM_RELIQUARY") {
                const flat = equip.flat;
                
                // Set Key (Hash du set -> Clé locale de Guoba)
                let targetHash = flat.setNameTextMapHash || "";
                let iconClean = "";
                
                if (flat.icon) {
                    iconClean = flat.icon.replace('.png', '');
                    if (iconToNameHashDb[iconClean]) {
                        targetHash = iconToNameHashDb[iconClean];
                    }
                }

                const setKey = hashToKeyDb[String(targetHash)] || "UnknownSet";
                
                // Rareté
                const stars = flat.rankLevel || 5;

                // Main stat
                const mainProp = flat.reliquaryMainstat;
                const mainStatKey = PROP_MAP[mainProp.mainPropId] || mainProp.mainPropId;
                
                // Substats
                const subStats: any[] = [];
                if (flat.reliquarySubstats) {
                    flat.reliquarySubstats.forEach((sub: any) => {
                        subStats.push({
                            key: PROP_MAP[sub.appendPropId] || sub.appendPropId,
                            value: sub.statValue
                        });
                    });
                }

                artefacts.push({
                    type: flat.equipType, // "EQUIP_SHOES", "EQUIP_RING", etc.
                    stars: stars,
                    setKey: String(setKey),
                    icon: iconClean,
                    mainStat: { key: mainStatKey, value: mainProp.statValue },
                    subStats: subStats
                });
            } else if (equip.flat && equip.flat.itemType === "ITEM_WEAPON") {
                const flat = equip.flat;
                const weaponData = equip.weapon || {};
                let refinement = 1;
                if (weaponData.affixMap) {
                    const keys = Object.keys(weaponData.affixMap);
                    if (keys.length > 0) {
                        refinement = weaponData.affixMap[keys[0]] + 1;
                    }
                }
                
                equippedWeapon = {
                    icon: flat.icon ? flat.icon.replace('.png', '') : "",
                    level: weaponData.level || 1,
                    refinement: refinement
                };
            }
        });

        // Extraction des stats globales du perso pour l'affichage (depuis Enka)
        const totalCritDMG = (avatar.fightPropMap && avatar.fightPropMap["22"]) ? avatar.fightPropMap["22"] : 0.5;
        const totalER = (avatar.fightPropMap && avatar.fightPropMap["23"]) ? avatar.fightPropMap["23"] : 1.0;
        
        const maxHp = (avatar.fightPropMap && avatar.fightPropMap["2000"]) ? avatar.fightPropMap["2000"] : 0;
        const curAttack = (avatar.fightPropMap && avatar.fightPropMap["2001"]) ? avatar.fightPropMap["2001"] : 0;
        const curDefense = (avatar.fightPropMap && avatar.fightPropMap["2002"]) ? avatar.fightPropMap["2002"] : 0;
        const eleMas = (avatar.fightPropMap && avatar.fightPropMap["28"]) ? avatar.fightPropMap["28"] : 0;

        const dmgKeys = ["30", "40", "41", "42", "43", "44", "45", "46"];
        let maxDmgBonus = 0;
        if (avatar.fightPropMap) {
            for (const key of dmgKeys) {
                if (avatar.fightPropMap[key] > maxDmgBonus) {
                    maxDmgBonus = avatar.fightPropMap[key];
                }
            }
        }
        const charLevel = (avatar.propMap && avatar.propMap["4001"] && avatar.propMap["4001"].val) ? avatar.propMap["4001"].val : 90;

        // Extraction de l'arme et de l'élément depuis avatarsDb
        const weaponTypeRaw = avatarInfo.WeaponType || "WEAPON_SWORD_ONE_HAND";
        const elementRaw = avatarInfo.Element || "None";
        const cons = avatar.talentIdList ? avatar.talentIdList.length : 0;

        // Objet final formaté pour `calculateCharacterScore`
        return {
            id: avatarId,
            name: nom,
            level: charLevel,
            element: elementRaw,
            weaponType: weaponTypeRaw, // Keep the old property as weaponType
            weapon: equippedWeapon, // The newly parsed weapon details
            cons: cons,
            isSimulation: false,
            buffedStats: {
                cr: totalCritRate // Nécessaire pour la pénalité d'overcap CR de scoring.js
            },
            stats: {
                maxHp,
                curAttack,
                curDefense,
                eleMas,
                dmgBonus: maxDmgBonus,
                critRate: totalCritRate / 100, // On le garde au format 0.X
                critDMG: totalCritDMG,
                enerRech: totalER
            },
            artefacts: artefacts
        };
    });

    return persos;
}
