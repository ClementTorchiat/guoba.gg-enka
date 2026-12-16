// src/components/profile/GlobalEvaluation.js
import { t } from '../../scripts/i18n.js';
import { calculateMaxTheoreticalScore, calculateRNGQuality, calculateRollDistribution, getGradeColor } from '../../scripts/scoring.js';
import { badgesConfig, USE_CUSTOM_BADGE_ICONS, hasNoFriendship, isStandardFiveStar, isLimitedFiveStar } from './badgesConfig.js';

export function computeGlobalBadgeStats(playerInfo, globalPersoData, uidStr = '', { avgEff = 0, avgScore = 0, avgRNG = 0, validChars = 0 } = {}) {
    const isAbyss = (playerInfo?.towerStarIndex || 0) >= 36;
    const isTheater = (playerInfo?.theaterStarIndex || 0) >= 8;
    const isTheaterLunar = (playerInfo?.theaterStarIndex || 0) >= 12;
    const isStygian = (playerInfo?.stygianIndex || 0) >= 5;
    const isStygianDiff6 = (playerInfo?.stygianIndex || 0) >= 6;
    const stygianSec = (playerInfo?.stygianSeconds > 0) ? playerInfo.stygianSeconds : null;

    let holyGrail = false, onsetGoblet = false, flatDefMagnet = false, level89Syndrome = false, level67EasterEgg = false;
    let highER = false, asthmatic = false, casino = false, alchemist = false, allInCrit = false, almostCrit = false, goldenRatio = false;
    let bruteForce = false, surgicalPrec = false, brickWall = false;
    let rainbowFan = 0, emblemFan = 0, fontaineDomainCount = 0, natlanDomainCount = 0, nodKraiDomainCount = 0;
    let setPurist = false, pacifist = false, hpSack = false, impostor = false;
    let tripleCrown = false, crownHoarder = false, fourStarGlory = false, leviathan = false, qiqiCurse = false, diogenes = false, nudist = false, level100Reached = false;
    let fourStarCount = 0, maxFriendshipCount = 0, friendshipEligibleCount = 0, costumeCount = 0;
    let evaluatedGradeCount = 0, sTierOrAboveCount = 0;
    let archonCount = 0, favoniusCount = 0, knightsFavoniusCount = 0, aloyFound = false, internFound = false;
    let elementCount = {};
    let akashamaxxing = false;
    let fatuiCount = 0;
    let healerCount = 0;
    let eluDeCelestia = false;
    let anomalieOffensive = false;
    let hasGhettoKing = false;
    let twinWeapons = false;
    const fiveStarWeaponCounts = {};
    const S_OR_ABOVE_GRADES = new Set(["S", "S+", "SS", "SS+", "SSS", "SSS+", "WTF", "WTF+", "ARCHON"]);

    const fatuiNames = ["Tartaglia", "Nomade", "Wanderer", "Arlecchino", "Sandrone", "Columbina"];
    const healerNames = [
        "Barbara", "Qiqi", "Sangonomiya Kokomi", "Baizhu",
        "Sigewinne", "Yaoyao", "Charlotte", "Diona", "Jean", "Mika", "Chevreuse", "Xianyun",
        "Kuki Shinobu", "Sayu", "Dori"
    ];
    const archonNames = ["Venti", "Zhongli", "Raiden", "Shogun Raiden", "Raiden Shogun", "Nahida", "Furina", "Mavuika", "Anastasya"];
    const starterPackNames = ["Amber", "Kaeya", "Lisa"];
    let starterCount = 0;
    let hasSandrone = false;
    let hasFurinaWithPipe = false;
    let hasRaidenCatch = false;
    let hasZhongliTassel = false;
    const hearthNames = ["Arlecchino", "Lyney", "Lynette", "Fréminet", "Freminet"];
    const kamisatoNames = ["Kamisato Ayato", "Kamisato Ayaka", "Thoma", "Thomas"];
    const aratakiNames = ["Arataki Itto", "Kuki Shinobu"];
    const adeptiNames = ["Xiao", "Ganyu", "Shenhe", "Xianyun", "Yanfei", "Zhongli", "Zibai"];
    const sumeruNames = ["Alhaitham", "Kaveh", "Tighnari", "Cyno"];
    const mermoniaNames = ["Neuvillette", "Furina", "Clorinde"];
    let mermoniaCount = 0;
    let hearthCount = 0;
    let kamisatoCount = 0;
    let aratakiCount = 0;
    let adeptiCount = 0;
    let sumeruCount = 0;

    let hasXianglingCatch = false;
    let hasMagieInterdite = false;
    let hasBennettC6 = false;
    let enfantCount = 0;
    let animalCount = 0;
    let hasZibaiAube = false;
    let hasDonutHonte = false;

    const enfantNames = ["Klee", "Qiqi", "Diona", "Sayu", "Nahida", "Dori", "Yaoyao", "Sigewinne", "Kachina", "Iansan", "Prune", "Aino"];
    const animalNames = ["Tighnari", "Gorou", "Kirara", "Lynette", "Diona", "Yae Miko", "Sigewinne", "Kachina", "Xilonen", "Ororon", "Varesa", "Sucrose"];
    const knightsFavoniusNames = ["Jean", "Kaeya", "Lisa", "Amber", "Albedo", "Eula", "Klee", "Mika", "Noëlle", "Noelle", "Varka", "Lohen"];

    globalPersoData.forEach(p => {
        if (p.level === 89) level89Syndrome = true;
        if (p.level === 67) level67EasterEgg = true;
        if (p.level === 100) level100Reached = true;

        if (p.artefacts) {
            p.artefacts.forEach(art => {
                let cv = 0;
                (art.subStats || []).forEach(sub => {
                    if (sub.key === "critRate_") cv += sub.value * 2;
                    if (sub.key === "critDMG_") cv += sub.value;
                    if (art.level === 20 && sub.key === "def" && sub.value >= 80) flatDefMagnet = true;
                });
                if (cv >= 50) holyGrail = true;
                if (art.type === "EQUIP_RING" && cv >= 40) {
                    const mainKey = art.mainStat?.key || art.mainStatKey;
                    const isElemGoblet = Boolean(mainKey && mainKey.endsWith("_dmg_") && mainKey !== "physical_dmg_");
                    const isOnSet = Boolean(art.setKey && p.setsCounter && p.setsCounter[art.setKey] >= 4);
                    const isUsefulElem = !p.weights || (p.weights[mainKey] ?? p.weights["elemental_dmg_"] ?? 1) > 0;
                    if (isElemGoblet && isOnSet && isUsefulElem) onsetGoblet = true;
                }
            });
        }
        if (p.combatStats) {
            if (p.combatStats.er > 200) highER = true;

            const erWeight = p.weights ? p.weights['enerRech_'] : undefined;
            const erReq = p.activeBuild?.er_req ?? p.charConfig?.er_req;
            const needsER = (erWeight === undefined || erWeight > 0) && (erReq === undefined || erReq > 100);
            if (needsER && Math.round(p.combatStats.er) === 100) asthmatic = true;

            if (p.combatStats.hp > 60000) hpSack = true;
            if (p.combatStats.cd >= 300) allInCrit = true;
            if (p.combatStats.atk >= 3500) bruteForce = true;
            if (p.combatStats.def >= 3500) brickWall = true;
            if (p.combatStats.cr >= 100) surgicalPrec = true;

            const em = p.combatStats.em || p.combatStats.eleMas || 0;
            if (em > 1000) alchemist = true;

            if (p.weights && p.weights['critRate_'] > 0.5) {
                const effectiveCR = p.buffedStats?.cr ?? p.combatStats.cr;
                if (effectiveCR >= 98 && effectiveCR < 100) almostCrit = true;
            }

            if (p.weights && p.weights['critRate_'] > 0.5 && p.weights['critDMG_'] > 0.5) {
                if (p.combatStats.cr < 40 && p.combatStats.cd > 200) casino = true;
                if (p.combatStats.cr >= 60 && p.combatStats.cr <= 100 && Math.abs(p.combatStats.cd - p.combatStats.cr * 2) <= 2) {
                    goldenRatio = true;
                }
            }

            if (p.weights) {
                const noCritNeeded = (!p.weights['critRate_'] || p.weights['critRate_'] === 0) && (!p.weights['critDMG_'] || p.weights['critDMG_'] === 0);
                const tooMuchCrit = (p.combatStats.cr >= 40 || p.combatStats.cd >= 100);
                if (noCritNeeded && tooMuchCrit) akashamaxxing = true;
            }

            const elem = p.combatStats.dmgBonusKey ? p.combatStats.dmgBonusKey.replace('_dmg_', '') : null;
            if (elem && elem !== 'physical') elementCount[elem] = (elementCount[elem] || 0) + 1;
        }

        if (p.rarity === 4 || p.stars === 4) fourStarCount++;
        if (archonNames.includes(p.nom)) archonCount++;
        if (p.nom === "Aloy") aloyFound = true;
        if (p.level <= 20) internFound = true;
        if (!hasNoFriendship(p)) {
            friendshipEligibleCount++;
            if (p.friendship >= 10) maxFriendshipCount++;
        }

        if (p.costumeId) costumeCount++;

        const gradeLetter = p.evaluation?.grade?.letter || (typeof p.evaluation?.grade === 'string' ? p.evaluation.grade : null);
        if (gradeLetter) {
            evaluatedGradeCount++;
            if (S_OR_ABOVE_GRADES.has(gradeLetter)) sTierOrAboveCount++;
        }

        if (p.talents && p.talents.length >= 3) {
            const t1 = p.talents[0].level || 0;
            const t2 = p.talents[1].level || 0;
            const t3 = p.talents[2].level || 0;
            if (t1 >= 10 && t2 >= 10 && t3 >= 10) {
                tripleCrown = true;
                if ((p.rarity === 4 || p.stars === 4) && p.level >= 90) fourStarGlory = true;
            }
            if (t1 === 9 && t2 === 9 && t3 === 9) crownHoarder = true;
            if (t1 === 1 && t2 === 1 && t3 === 1 && p.level >= 80) pacifist = true;
        }

        if (p.weapon) {
            const weaponRarity = p.weapon.stars || p.weapon.rarity || 1;
            const weaponRefinement = p.weapon.rank || p.weapon.refinement || 1;
            const weaponKey = p.weapon.key;
            if (weaponRarity === 5 && weaponKey) {
                fiveStarWeaponCounts[weaponKey] = (fiveStarWeaponCounts[weaponKey] || 0) + 1;
                if (fiveStarWeaponCounts[weaponKey] >= 2) twinWeapons = true;
            }
            if (isLimitedFiveStar(p) && p.cons === 6 && weaponRarity === 5 && weaponRefinement === 5) leviathan = true;
            const intentional3StarWeapon = weaponKey === "ThrillingTalesOfDragonSlayers"
                || (p.nom === "Zhongli" && weaponKey === "BlackTassel")
                || (p.nom === "Zibai" && weaponKey === "HarbingerOfDawn");
            if (p.rarity === 5 && !hasNoFriendship(p) && p.level >= 80 && weaponRarity <= 3 && !intentional3StarWeapon) diogenes = true;
            if (p.level >= 90 && weaponRarity === 3) hasGhettoKing = true;
            if (p.weapon.name && p.weapon.name.includes("Favonius")) favoniusCount++;
        }

        if (p.cons === 6 && isStandardFiveStar(p)) qiqiCurse = true;
        if (p.level >= 80 && (!p.artefacts || p.artefacts.length === 0)) nudist = true;

        if (p.artefacts && Array.isArray(p.artefacts) && p.weights) {
            p.artefacts.forEach(art => {
                if (art.type === "EQUIP_BRACER" || art.type === "EQUIP_NECKLACE") return;
                const mainStatKey = art.mainStat?.key || art.mainStatKey;
                if (!mainStatKey) return;
                let w = p.weights[mainStatKey];
                if (w === undefined && mainStatKey.includes("_dmg_")) w = p.weights["elemental_dmg_"];
                if (w === 0) impostor = true;
            });
        }

        const hasArtifacts = Array.isArray(p.artefacts)
            ? p.artefacts.length > 0
            : Boolean(p.setsCounter && Object.keys(p.setsCounter).length > 0);
        if (p.setsCounter) {
            if (p.setsCounter['EmblemOfSeveredFate'] >= 4) emblemFan++;
            if (p.setsCounter['MarechausseeHunter'] >= 4 || p.setsCounter['GoldenTroupe'] >= 4) fontaineDomainCount++;
            if (p.setsCounter['ObsidianCodex'] >= 4 || p.setsCounter['ScrollOfTheHeroOfCinderCity'] >= 4) natlanDomainCount++;
            if (p.setsCounter['SilkenMoonsSerenade'] >= 4 || p.setsCounter['NightOfTheSkysUnveiling'] >= 4) nodKraiDomainCount++;
            if (Object.values(p.setsCounter).some(c => c >= 5)) setPurist = true;
            if (hasArtifacts && Object.values(p.setsCounter).every(c => c < 4)) rainbowFan++;
        } else if (hasArtifacts) {
            rainbowFan++;
        }

        if (fatuiNames.includes(p.nom)) fatuiCount++;
        if (healerNames.includes(p.nom)) healerCount++;
        if (knightsFavoniusNames.includes(p.nom)) knightsFavoniusCount++;

        const artsPlus20 = Array.isArray(p.artefacts) ? p.artefacts.filter(art => art.level === 20).length : 0;
        const charConfig = { ...p.charConfig, ...(p.activeBuild || {}) };
        const rollStats = calculateRollDistribution(p, charConfig);
        if (artsPlus20 === 5 && rollStats.total > 0 && rollStats.deadCount === 0) eluDeCelestia = true;

        if (p.combatStats && p.artefacts) {
            const em = p.combatStats.em || p.combatStats.eleMas || 0;
            const er = Math.round(p.combatStats.er || 0);
            if (em === 0 && er === 100 && artsPlus20 === 5) anomalieOffensive = true;
        }

        if (starterPackNames.includes(p.nom)) starterCount++;
        if (p.nom === "Sandrone") hasSandrone = true;
        if (p.nom === "Furina" && p.weapon && p.weapon.key === "FleuveCendreFerryman") hasFurinaWithPipe = true;
        if (p.nom && p.nom.includes("Raiden") && p.weapon && p.weapon.key === "TheCatch") hasRaidenCatch = true;
        if (p.nom === "Zhongli" && p.weapon && p.weapon.key === "BlackTassel") hasZhongliTassel = true;
        if (hearthNames.includes(p.nom)) hearthCount++;
        if (kamisatoNames.includes(p.nom)) kamisatoCount++;
        if (aratakiNames.includes(p.nom)) aratakiCount++;
        if (adeptiNames.includes(p.nom)) adeptiCount++;
        if (sumeruNames.includes(p.nom)) sumeruCount++;
        if (mermoniaNames.includes(p.nom)) mermoniaCount++;

        if (p.nom === "Xiangling" && p.weapon && p.weapon.key === "TheCatch") hasXianglingCatch = true;
        if (p.weapon && p.weapon.key === "ThrillingTalesOfDragonSlayers") hasMagieInterdite = true;
        if (p.nom === "Bennett" && p.cons === 6) hasBennettC6 = true;
        if (enfantNames.includes(p.nom)) enfantCount++;
        if (animalNames.includes(p.nom)) animalCount++;
        if (p.nom === "Zibai" && p.weapon && p.weapon.key === "HarbingerOfDawn") hasZibaiAube = true;
        if (p.weapon && (p.weapon.key === "EverlastingMoonglow" || p.weapon.key === "JadefallsSplendor")) hasDonutHonte = true;
    });

    let monopolyElem = null;
    let supremacyElem = null;
    Object.entries(elementCount).forEach(([elem, count]) => {
        if (count === globalPersoData.length && globalPersoData.length >= 4) {
            monopolyElem = elem;
        } else if (count > Math.ceil(globalPersoData.length / 2) && globalPersoData.length >= 4 && !monopolyElem) {
            supremacyElem = elem;
        }
    });

    const eliteAbsolute = globalPersoData.length >= 8
        && evaluatedGradeCount === globalPersoData.length
        && sTierOrAboveCount === globalPersoData.length;

    return {
        uidStr, playerInfo, avgEff, avgScore, avgRNG, validChars, globalPersoData,
        isAbyss, isTheater, isTheaterLunar, isStygian, isStygianDiff6, stygianSec,
        holyGrail, onsetGoblet, flatDefMagnet, level89Syndrome, level67EasterEgg,
        highER, asthmatic, casino, alchemist, allInCrit, almostCrit, goldenRatio,
        bruteForce, surgicalPrec, brickWall,
        rainbowFan, emblemFan, fontaineDomainCount, natlanDomainCount, nodKraiDomainCount,
        setPurist, pacifist, hpSack, impostor,
        tripleCrown, crownHoarder, fourStarGlory, leviathan, qiqiCurse, diogenes, nudist, level100Reached,
        fourStarCount, maxFriendshipCount, friendshipEligibleCount, costumeCount, eliteAbsolute,
        archonCount, favoniusCount, knightsFavoniusCount, aloyFound, internFound,
        elementCount, akashamaxxing, fatuiCount, healerCount, eluDeCelestia, anomalieOffensive,
        starterCount, hasSandrone, hasFurinaWithPipe, hasRaidenCatch, hasZhongliTassel,
        hearthCount, kamisatoCount, aratakiCount, adeptiCount, sumeruCount, mermoniaCount,
        hasXianglingCatch, hasMagieInterdite, hasBennettC6, enfantCount, animalCount,
        hasZibaiAube, hasDonutHonte, hasGhettoKing, twinWeapons,
        c6FiveStars: globalPersoData.filter(p => isLimitedFiveStar(p) && p.cons === 6).length,
        monopolyElem, supremacyElem
    };
}

export function renderGlobalEvaluation(playerInfo, globalPersoData, uidStr = '') {
    const evalContainer = document.getElementById('global-evaluation');
    if (!evalContainer) return;

    if (!globalPersoData || globalPersoData.length === 0) {
        evalContainer.style.display = 'none';
        return;
    }
    evalContainer.style.display = 'flex';

    const namecardsData = window.namecardsData || {};
    const namecard = namecardsData[String(playerInfo?.nameCardId)];
    let bannerUrl = namecard && namecard.Icon ? `https://enka.network${namecard.Icon}` : '';

    let totalScore = 0, totalEfficiency = 0, totalRNG = 0, validChars = 0;
    let totalCurrentRolls = 0;
    let totalMaxRolls = 0;

    globalPersoData.forEach(p => {
        if (p.evaluation && p.evaluation.score) {
            const config = { ...p.charConfig, ...(p.activeBuild || {}) };
            const pot = calculateMaxTheoreticalScore(p, config);
            const maxRolls = (pot && pot.totalRolls > 0) ? pot.totalRolls : 45;

            const currentRolls = parseFloat(p.evaluation.totalRolls) || 0;
            const currentScore = parseFloat(p.evaluation.score) || 0;

            totalCurrentRolls += currentRolls;
            totalMaxRolls += parseFloat(maxRolls);
            totalScore += currentScore;

            if (pot && pot.score > 0) {
                totalEfficiency += (currentScore / pot.score) * 100;
            }
            totalRNG += calculateRNGQuality(p, { weights: p.weights });
            validChars++;
        }
    });

    const avgScore = validChars > 0 ? (totalScore / validChars) : 0;
    const avgEff = validChars > 0 ? (totalEfficiency / validChars) : 0;
    const avgRNG = validChars > 0 ? (totalRNG / validChars) : 0;

    let globalGrade = { letter: "F", color: getGradeColor("F") };

    if (validChars > 0 && totalMaxRolls > 0) {
        const labels = [
            "F", "F+", "D", "D+", "C", "C+", "B", "B+", "A", "A+",
            "S", "S+", "SS", "SS+", "SSS", "SSS+", "WTF", "WTF+", "ARCHON"
        ];
        const steps = labels.length - 1;
        const globalInterval = totalMaxRolls / steps;

        for (let i = steps; i >= 0; i--) {
            const threshold = i * globalInterval;
            if (totalCurrentRolls >= threshold - (0.05 * validChars)) {
                globalGrade = { letter: labels[i], color: getGradeColor(labels[i]) };
                break;
            }
        }
    }


    const stats = computeGlobalBadgeStats(playerInfo, globalPersoData, uidStr, {
        avgEff, avgScore, avgRNG, validChars
    });

    const badgesData = badgesConfig
        .filter(b => b.condition(stats))
        .map(b => ({
            id: b.id,
            icon: USE_CUSTOM_BADGE_ICONS
                ? (b.getIcon ? b.getIcon(stats) : b.icon)
                : (b.emoji || b.icon),
            name: b.getName ? b.getName(stats) : t(b.nameKey),
            desc: b.getDesc ? b.getDesc(stats) : t(b.descKey),
            bgRgba: b.bg,
            tooltipColor: b.tooltipColor,
            priority: b.priority,
            tier: b.tier || 'standard',
            glowColor: b.glowColor || null,
            glowAccent: b.glowAccent || null
        }))
        .sort((a, b) => a.priority - b.priority);

    let animatedIndex = 0;
    const badges = badgesData.map(b => {
        const safeDesc = b.desc.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, "\\'");
        const tierClass = b.tier === 'prestige'
            ? ' guoba-badge-prestige'
            : (b.tier === 'rare' ? ' guoba-badge-rare' : '');
        const styleParts = [`background: ${b.bgRgba}`];
        if (b.tier === 'prestige' && b.glowColor) {
            styleParts.push(`--badge-glow: ${b.glowColor}`);
            styleParts.push(`--badge-glow-accent: ${b.glowAccent || b.glowColor}`);
        }
        if (b.tier === 'prestige' || b.tier === 'rare') {
            styleParts.push(`--badge-anim-delay: -${(animatedIndex * 1.35).toFixed(2)}s`);
            animatedIndex++;
        }
        const iconHtml = typeof b.icon === 'string' && b.icon.startsWith('/')
            ? `<img class="guoba-badge-icon guoba-badge-icon-img" src="${b.icon}" alt="" loading="lazy" decoding="async">`
            : `<span class="guoba-badge-icon">${b.icon}</span>`;
        return `
            <div class="guoba-badge${tierClass}" data-badge-id="${b.id}" style="${styleParts.join('; ')};"
                 onmouseenter="showGlobalTooltip(this, '${safeDesc}', '${b.tooltipColor}')"
                 onmouseleave="hideGlobalTooltip()">
                ${iconHtml}
                <span class="guoba-badge-name">${b.name}</span>
            </div>
        `;
    });

    evalContainer.innerHTML = `
        ${bannerUrl ? `<img class="player-profile-bg" src="${bannerUrl}" alt="" crossorigin="anonymous">` : `<div class="player-profile-bg"></div>`}
        
        <div class="player-profile-inner" style="position: relative; z-index: 2; display: flex; width: 100%; height: 100%; align-items: center; gap: 12px;">
            <div class="player-profile-grade-col" style="display: flex; flex-direction: column; justify-content: center; align-items: center; padding-right: 12px; padding-left: 12px; gap: 4px; border-right: 1px solid rgba(255,255,255,0.2); height: 100%; flex-shrink: 0;">
                <p style="font-size: 9px; text-transform: uppercase; color: rgba(255,255,255,0.6); margin: 0;">${t('ui.eval.globalGrade')}</p>
                <p class="player-profile-grade-val" style="font-size: 42px; font-weight: normal; color: ${globalGrade.color}; line-height: 1; text-shadow: 0 0 10px ${globalGrade.color}40; margin:0;">${globalGrade.letter}</p>
            </div>
            <div class="player-profile-stats-col" style="display: flex; flex-direction: column; text-align: center; justify-content: center; gap: 2px; padding-right: 12px; border-right: 1px solid rgba(255,255,255,0.2); height: 100%; flex-shrink: 0;">
                <div class="player-profile-stat-box">
                    <p style="font-size: 9px; text-transform: uppercase; color: rgba(255,255,255,0.6); margin:0;">${t('ui.eval.efficiency')}</p>
                    <p class="player-profile-stat-val" style="font-size: 14px; color: var(--text-always-white); margin:0;">${avgEff.toFixed(1)}%</p>
                </div>
                <div class="player-profile-stat-box">
                    <p style="font-size: 9px; text-transform: uppercase; color: rgba(255,255,255,0.6); margin:0;">${t('ui.eval.score')}</p>
                    <p class="player-profile-stat-val" style="font-size: 14px; color: var(--text-always-white); margin:0;">${avgScore.toFixed(1)}</p>
                </div>
            </div>
            <div class="player-profile-badges-col" style="flex: 1; min-width: 0; height: 100%; display: flex; flex-direction: column; justify-content: flex-start; overflow: hidden; padding: 4px 8px 2px 4px; margin-left: -4px; box-sizing: border-box;">
                <p style="font-size: 9px; text-transform: uppercase; color: rgba(255,255,255,0.6); margin: 1px 0 2px 0; line-height: 1; flex-shrink: 0;">${t('ui.eval.badges')}</p>
                <div class="card-buff-list-container badges-scroll" style="display: flex; flex-wrap: wrap; align-content: flex-start; gap: 5px; overflow-y: auto; overflow-x: hidden; padding: 3px 6px 4px 4px; margin: 0 0 0 -4px; max-height: 58px; box-sizing: border-box;">
                    ${badges.length > 0 ? badges.join('') : `<p style="color: rgba(255,255,255,0.5); font-size: 11px; font-style: italic;">${t('ui.eval.noBadge')}</p>`}
                </div>
            </div>
        </div>
    `;
}
