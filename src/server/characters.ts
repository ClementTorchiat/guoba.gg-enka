import { getEnkaAvatars, getIconToNameHash, fetchGithubEnkaJson } from "./enkaParser";
import MIN_WEAPONS from "../data/enka_weapons_min.json";

export const ENKA_TO_LOCAL_NAME: Record<string, string> = {
  Alhatham: "Alhaitham",
  Ambor: "Amber",
  Itto: "Arataki_Itto",
  Baizhuer: "Baizhu",
  Freminet: "Fréminet",
  Hutao: "Hu_Tao",
  Qin: "Jean",
  Kazuha: "Kaedehara_Kazuha",
  Ayaka: "Kamisato_Ayaka",
  Ayato: "Kamisato_Ayato",
  Momoka: "Kirara",
  Sara: "Kujou_Sara",
  Shinobu: "Kuki_Shinobu",
  Lanyan: "Lan_Yan",
  Liney: "Lyney",
  Wanderer: "Nomade",
  Noel: "Noëlle",
  Olorun: "Ororon",
  Rosaria: "Rosalia",
  MarionetteNew: "Sandrone",
  Kokomi: "Sangonomiya_Kokomi",
  Heizo: "Shikanoin_Heizou",
  Shougun: "Shogun_Raiden",
  Tohma: "Thomas",
  Liuyun: "Xianyun",
  Yae: "Yae_Miko",
  Feiyan: "Yanfei",
  Mizuki: "Yumemizuki_Mizuki",
  Yunjin: "Yun_Jin",
  Linette: "Lynette",
  SkirkNew: "Skirk",
  Emilie: "Émilie",
};

export const LOCAL_TO_ENKA_NAME: Record<string, string> = {};
for (const [enka, local] of Object.entries(ENKA_TO_LOCAL_NAME)) {
  LOCAL_TO_ENKA_NAME[local] = enka;
}

export const ELEMENT_COLORS: Record<string, string> = {
  pyro: "#C25C3C",
  hydro: "#3B74BB",
  dendro: "#73A23C",
  electro: "#8357B0",
  anemo: "#2DB88F",
  cryo: "#25B3D4",
  geo: "#BE9742",
  physical: "#cccccc",
};

export const ARCHETYPE_ROLES = new Set(["Hexerei", "Lunar", "Stellar"]);

export const ENKA_ELEMENT_MAP: Record<string, string> = {
  Fire: "pyro",
  Water: "hydro",
  Grass: "dendro",
  Electric: "electro",
  Wind: "anemo",
  Ice: "cryo",
  Rock: "geo",
};

// Caches server-side (en mémoire)
let cachedCharConfigs: Record<string, any> | null = null;
let cachedEnkaAvatarMap: Record<string, any> | null = null;

export async function getCharConfigs() {
  if (!cachedCharConfigs) {
    // Dans src/server, on pointe vers ../../data/characters/*.json
    const charConfigsLoaders = import.meta.glob("../../data/characters/*.json", { eager: true });
    const configs: Record<string, any> = {};
    for (const path in charConfigsLoaders) {
      const fileName = path.split("/").pop()?.replace(".json", "") || "";
      configs[fileName] = (charConfigsLoaders[path] as any).default || charConfigsLoaders[path];
    }
    cachedCharConfigs = configs;
  }
  return cachedCharConfigs;
}

export async function getEnkaAvatarMap() {
  if (!cachedEnkaAvatarMap) {
    const avatarsDb = await getEnkaAvatars();
    const map: Record<string, any> = {};
    for (const avatarId in avatarsDb) {
      const avatar = avatarsDb[avatarId];
      if (avatar.SideIconName) {
        let cleanName = avatar.SideIconName.replace("/ui/UI_AvatarIcon_Side_", "").replace(".png", "");
        map[cleanName] = avatar;
      }
    }
    cachedEnkaAvatarMap = map;
  }
  return cachedEnkaAvatarMap;
}

export function getFinalEnkaName(localName: string) {
  const enkaName = LOCAL_TO_ENKA_NAME[localName] || localName;
  if (enkaName === "Manekin" || enkaName === "Manekina" || enkaName.includes("Manekin")) {
    return "MannequinBoy";
  }
  const isTraveler = enkaName.includes("Traveler") || enkaName.includes("Voyageur") || enkaName.includes("Player");
  return isTraveler ? "PlayerBoy" : enkaName;
}

export function getEnkaImages(localName: string) {
  const finalEnkaName = getFinalEnkaName(localName);
  if (finalEnkaName === "MannequinBoy" || finalEnkaName === "MannequinGirl") {
    return {
      avatarImg: `https://enka.network/ui/UI_AvatarIcon_${finalEnkaName}.png`,
      gachaImg: `https://enka.network/ui/UI_Gacha_AvatarImg_${finalEnkaName}.png`,
    };
  }
  return {
    avatarImg: `https://enka.network/ui/UI_AvatarIcon_${finalEnkaName}.png`,
    gachaImg: `https://enka.network/ui/UI_Gacha_AvatarImg_${finalEnkaName}.webp`,
  };
}

import locsData from "../../locs.json";

let cachedLocs: any = null;
let assetToLocalizedNames: Record<string, { fr: string, en: string }> | null = null;
let cachedWeaponIconToHash: Record<string, string> | null = null;
let weaponsFallbackFetched = false;

export function getLocs() {
  if (!cachedLocs) {
    cachedLocs = locsData;
  }
  return cachedLocs;
}

async function getWeaponIconToHash(forceFallback = false): Promise<Record<string, string>> {
  if (!cachedWeaponIconToHash) {
    cachedWeaponIconToHash = { ...(MIN_WEAPONS as Record<string, string>) };
  }

  if ((Object.keys(cachedWeaponIconToHash).length === 0 || forceFallback) && !weaponsFallbackFetched) {
    weaponsFallbackFetched = true;
    try {
      const weapons = await fetchGithubEnkaJson('weapons.json');
      for (const w of Object.values(weapons as any)) {
        if ((w as any)?.Icon && (w as any)?.NameTextMapHash !== undefined) {
          const iconClean = String((w as any).Icon).split('/').pop()?.replace('.png', '');
          if (iconClean) {
            cachedWeaponIconToHash[iconClean] = String((w as any).NameTextMapHash);
          }
        }
      }
    } catch (err) {
      console.warn('[characters] Fallback GitHub weapons.json échoué:', err);
    }
  }

  return cachedWeaponIconToHash;
}

async function getMergedIconToHash(forceFallback = false): Promise<Record<string, string>> {
  const [weaponsMap, relicsMap] = await Promise.all([
    getWeaponIconToHash(forceFallback),
    getIconToNameHash(forceFallback)
  ]);
  return { ...weaponsMap, ...relicsMap };
}

export async function getAssetTranslations(teammateAssets: Record<string, string>) {
  if (assetToLocalizedNames) return assetToLocalizedNames;

  const locs = getLocs();
  let iconToHash = await getMergedIconToHash(false);

  const hasMissingAsset = Object.values(teammateAssets || {}).some(url => {
    const icon = String(url || '').split('/').pop()?.replace('.png', '') || '';
    return icon && !iconToHash[icon];
  });
  if (hasMissingAsset) {
    iconToHash = await getMergedIconToHash(true);
  }

  const res: Record<string, { fr: string, en: string }> = {};
  for (const [key, url] of Object.entries(teammateAssets)) {
    const icon = url.split('/').pop()?.replace('.png', '');
    const hash = iconToHash[icon || ''];
    if (hash) {
      res[key] = {
        fr: locs.fr[hash] || key,
        en: locs.en[hash] || key
      };
    } else {
      res[key] = { fr: key, en: key };
    }
  }
  assetToLocalizedNames = res;
  return res;
}

export async function getIconTranslationMap() {
  const iconToHash = await getMergedIconToHash(false);
  const locs = getLocs();
  const map: Record<string, { fr: string, en: string }> = {};
  for (const [icon, hash] of Object.entries(iconToHash)) {
    map[icon] = {
      fr: locs.fr[hash] || icon,
      en: locs.en[hash] || icon
    };
  }
  return map;
}

export const TRAVELER_ELEMENT_INFO: Record<string, { fr: string, en: string, element: string }> = {
  Traveler_Anemo: { fr: "Voyageur Anémo", en: "Anemo Traveler", element: "anemo" },
  Traveler_Geo: { fr: "Voyageur Géo", en: "Geo Traveler", element: "geo" },
  Traveler_Electro: { fr: "Voyageur Électro", en: "Electro Traveler", element: "electro" },
  Traveler_Dendro: { fr: "Voyageur Dendro", en: "Dendro Traveler", element: "dendro" },
  Traveler_Hydro: { fr: "Voyageur Hydro", en: "Hydro Traveler", element: "hydro" },
  Traveler_Pyro: { fr: "Voyageur Pyro", en: "Pyro Traveler", element: "pyro" },
  Traveler_Cryo: { fr: "Voyageur Cryo", en: "Cryo Traveler", element: "cryo" },
};

export function getCharElementAndWeapon(charName: string, enkaAvatarMap: Record<string, any>) {
  if (TRAVELER_ELEMENT_INFO[charName]) {
    return {
      element: TRAVELER_ELEMENT_INFO[charName].element,
      weapon: "sword"
    };
  }
  if (charName === "Manekin" || charName === "Manekina") {
    return {
      element: "anemo",
      weapon: "sword"
    };
  }
  const finalEnkaName = getFinalEnkaName(charName);
  let element = "physical";
  let weapon = "sword";
  if (enkaAvatarMap[finalEnkaName]) {
    const enkaAvatar = enkaAvatarMap[finalEnkaName];
    if (enkaAvatar.Element) {
      element = ENKA_ELEMENT_MAP[enkaAvatar.Element] || enkaAvatar.Element.toLowerCase();
    }
    if (enkaAvatar.WeaponType) {
      weapon = enkaAvatar.WeaponType.toLowerCase().replace("weapon_", "").replace("_one_hand", "").replace("pole", "polearm");
    }
  }
  return { element, weapon };
}

export async function getCharNamesTranslations(charName: string) {
  if (TRAVELER_ELEMENT_INFO[charName]) {
    return {
      fr: TRAVELER_ELEMENT_INFO[charName].fr,
      en: TRAVELER_ELEMENT_INFO[charName].en
    };
  }
  if (charName === "Manekin" || charName === "Manekina") {
    return {
      fr: "Manekin",
      en: "Manekin"
    };
  }
  const locs = getLocs();
  const enkaAvatarMap = await getEnkaAvatarMap();
  const finalEnkaName = getFinalEnkaName(charName);
  const avatar = enkaAvatarMap[finalEnkaName];
  if (avatar && avatar.NameTextMapHash) {
    return {
      fr: locs.fr[avatar.NameTextMapHash] || charName.replace(/_/g, ' '),
      en: locs.en[avatar.NameTextMapHash] || charName.replace(/_/g, ' ')
    };
  }
  return {
    fr: charName.replace(/_/g, ' '),
    en: charName.replace(/_/g, ' ')
  };
}

export interface BaseCharacterEntry {
  name: string;
  originalName: string;
  translations: { fr: string; en: string };
  color: string;
  element: string;
  avatarImg: string;
  gachaImg: string;
  leaderboards: Array<{ id: string; teams: any[] }>;
  isNew: boolean;
}

export interface BaseLeaderboardData {
  baseCharacterList: BaseCharacterEntry[];
  totalLeaderboards: number;
  assetTranslations: any;
}

let cachedBaseLeaderboardData: BaseLeaderboardData | null = null;

export async function getBaseLeaderboardData(teammateAssets: Record<string, string>): Promise<BaseLeaderboardData> {
  if (cachedBaseLeaderboardData) {
    return cachedBaseLeaderboardData;
  }

  const CHAR_CONFIGS = await getCharConfigs();
  const enkaAvatarMap = await getEnkaAvatarMap();
  const assetTranslations = await getAssetTranslations(teammateAssets);

  let totalLeaderboards = 0;
  const baseCharacterList: BaseCharacterEntry[] = [];

  for (const charName in CHAR_CONFIGS) {
    const config = CHAR_CONFIGS[charName];
    const color = config.color || "#5053bb";
    const leaderboardsMap = new Map();

    for (const [buildName, buildData] of Object.entries(config.builds || {})) {
      const data = buildData as any;
      const lbId = data.leaderboard_id || buildName;

      if (!leaderboardsMap.has(lbId)) {
        leaderboardsMap.set(lbId, {
          id: lbId,
          teams: []
        });
        totalLeaderboards++;
      }

      if (data.team) {
        leaderboardsMap.get(lbId).teams.push({ team: data.team, slot: data.slot });
      }
    }

    if (leaderboardsMap.size === 0) continue;

    const { avatarImg: enkaAvatarImg, gachaImg: enkaGachaImg } = getEnkaImages(charName);
    const { element: mainElem } = getCharElementAndWeapon(charName, enkaAvatarMap);
    const charTranslations = await getCharNamesTranslations(charName);

    baseCharacterList.push({
      name: charName.replace(/_/g, ' '),
      originalName: charName,
      translations: charTranslations,
      color: color,
      element: mainElem,
      avatarImg: enkaAvatarImg,
      gachaImg: enkaGachaImg,
      leaderboards: Array.from(leaderboardsMap.values()),
      isNew: config.isNew || false
    });
  }

  cachedBaseLeaderboardData = {
    baseCharacterList,
    totalLeaderboards,
    assetTranslations
  };

  return cachedBaseLeaderboardData;
}

let cachedArchetypeCounts: { counts: Record<string, number>; timestamp: number } | null = null;
const ARCHETYPE_CACHE_TTL_MS = 60 * 1000; // 60s cache mémoire côté serveur

export async function getArchetypeCounts(supabase: any): Promise<Record<string, number>> {
  const now = Date.now();
  if (cachedArchetypeCounts && (now - cachedArchetypeCounts.timestamp < ARCHETYPE_CACHE_TTL_MS)) {
    return cachedArchetypeCounts.counts;
  }

  try {
    const { data: buildsData, error } = await supabase.from('build_counts_by_archetype').select('*');
    if (buildsData && !error) {
      const counts: Record<string, number> = {};
      for (const b of buildsData) {
        counts[b.archetype] = Number(b.count);
      }
      cachedArchetypeCounts = { counts, timestamp: now };
      return counts;
    } else if (error) {
      console.error("Erreur lors de la récupération des statistiques:", error);
    }
  } catch (err) {
    console.error("Erreur réseau Supabase:", err);
  }

  if (cachedArchetypeCounts) {
    return cachedArchetypeCounts.counts;
  }
  return {};
}
