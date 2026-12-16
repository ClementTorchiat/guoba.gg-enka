import { describe, it, expect } from 'vitest';
import { computeMarginalRollGains, getCritAdvice, renderCritAdvice } from '../src/components/advice/CritAdvice.js';
import { t } from '../src/scripts/i18n.js';

const STANDARD_ATK_CONFIG = {
    weights: { critRate_: 1, critDMG_: 1, atk_: 0.75, enerRech_: 0.3 }
};

describe('CritAdvice — computeMarginalRollGains & scaling detection', () => {
    it('returns usesCrit=false for non-CRIT configs', () => {
        const res = computeMarginalRollGains({ cr: 20, cd: 70 }, { weights: { hp_: 1, enerRech_: 1 } });
        expect(res.usesCrit).toBe(false);
        expect(res.scalingStat).toBeNull();
    });

    it('caps effective CR gain at 100% and computes exact CD gain', () => {
        const atCap = computeMarginalRollGains({ cr: 100, cd: 200 }, STANDARD_ATK_CONFIG);
        expect(atCap.crGainPct).toBe(0);
        expect(atCap.cdGainPct).toBeGreaterThan(0);

        const overCap = computeMarginalRollGains({ cr: 115, cd: 200 }, STANDARD_ATK_CONFIG);
        expect(overCap.crGainPct).toBe(0);
        expect(overCap.cdGainPct).toBeCloseTo(atCap.cdGainPct, 5);
    });

    it('captures extreme Crit DMG skew (e.g. 95% CR / 350% CD) favoring Crit Rate', () => {
        const skewed = computeMarginalRollGains({ cr: 95, cd: 350 }, STANDARD_ATK_CONFIG);
        expect(skewed.crGainPct).toBeGreaterThan(skewed.cdGainPct * 1.15);
    });

    it('reflects ATK% diminishing returns with external buffs (Bennett vs unbuffed)', () => {
        const unbuffed = computeMarginalRollGains(
            { cr: 85, cd: 190, atk: 1500 },
            STANDARD_ATK_CONFIG,
            { atk: 950, hp: 12000, def: 750 }
        );
        const withBennett = computeMarginalRollGains(
            { cr: 85, cd: 190, atk: 3300 },
            STANDARD_ATK_CONFIG,
            { atk: 950, hp: 12000, def: 750 }
        );

        expect(unbuffed.scalingStat.key).toBe('atk_');
        expect(unbuffed.scalingStat.approximate).toBe(false);
        expect(unbuffed.scalingStat.gainPct).toBeGreaterThan(withBennett.scalingStat.gainPct * 2);
    });

    it('flags split-scaling (Chiori-style DEF% + minor ATK%) as approximate', () => {
        const chioriConfig = {
            weights: { critRate_: 1, critDMG_: 1, def_: 1, atk_: 0.4 }
        };
        const res = computeMarginalRollGains(
            { cr: 82, cd: 185, def: 2100, atk: 1250 },
            chioriConfig,
            { atk: 800, hp: 11400, def: 953 }
        );

        expect(res.hasSplit).toBe(true);
        expect(res.hasEm).toBe(false);
        expect(res.hasSplitOrEm).toBe(true);
        expect(res.scalingStat.key).toBe('def_');
        expect(res.scalingStat.approximate).toBe(true);
    });

    it('flags reaction EM builds (Arlecchino Melt-style) as approximate', () => {
        const meltConfig = {
            weights: { critRate_: 1, critDMG_: 1, atk_: 1, eleMas: 0.7 }
        };
        const res = computeMarginalRollGains(
            { cr: 85, cd: 195, atk: 2150, em: 180 },
            meltConfig,
            { atk: 960, hp: 13103, def: 765 }
        );

        expect(res.hasEm).toBe(true);
        expect(res.isPureEmScaler).toBe(false);
        expect(res.scalingStat.key).toBe('atk_');
        expect(res.scalingStat.approximate).toBe(true);
    });

    it('treats pure EM + CRIT characters (Nefer/Mitya-style) as EM primary scalers', () => {
        const pureEmConfig = {
            weights: { critRate_: 1, critDMG_: 1, eleMas: 1, enerRech_: 0.4 }
        };
        const lowEm = computeMarginalRollGains(
            { cr: 80, cd: 180, em: 450, atk: 1100 },
            pureEmConfig,
            { atk: 750, hp: 11000, def: 650 }
        );
        const highEm = computeMarginalRollGains(
            { cr: 80, cd: 180, em: 1200, atk: 1100 },
            pureEmConfig,
            { atk: 750, hp: 11000, def: 650 }
        );

        expect(lowEm.isPureEmScaler).toBe(true);
        expect(lowEm.scalingStat.key).toBe('eleMas');
        expect(lowEm.scalingStat.approximate).toBe(true);
        expect(lowEm.scalingStat.gainPct).toBeGreaterThan(highEm.scalingStat.gainPct * 2);
    });
});

describe('CritAdvice — getCritAdvice decisions', () => {
    it('handles non-CRIT, overcap, 100% cap, below60, balanced, and skewed ratios', () => {
        expect(getCritAdvice(20, 70, { weights: { hp_: 1 } }).color).toBe('var(--status-neutral)');

        const overcap = getCritAdvice(104.5, 220, STANDARD_ATK_CONFIG);
        expect(overcap.color).toBe('var(--status-danger)');
        expect(overcap.msg).toContain('104.5');

        const cap100 = getCritAdvice(100, 220, STANDARD_ATK_CONFIG);
        expect(cap100.color).toBe('#00FFFF');

        const lowCr = getCritAdvice(52, 220, STANDARD_ATK_CONFIG);
        expect(lowCr.color).toBe('var(--status-danger)');

        const extremeCd = getCritAdvice(95, 350, STANDARD_ATK_CONFIG);
        expect(extremeCd.color).toBe('var(--status-warning)');
        expect(extremeCd.marginal.crGainPct).toBeGreaterThan(extremeCd.marginal.cdGainPct);

        const balanced = getCritAdvice(88, 178, STANDARD_ATK_CONFIG);
        expect(balanced.color).toBe('var(--status-success)');
    });

    it('recommends scaling stat when marginal ATK% gain strongly outweighs CRIT', () => {
        const starvedAtk = getCritAdvice(
            90,
            230,
            STANDARD_ATK_CONFIG,
            { atk: 950, hp: 12000, def: 750 },
            { cr: 90, cd: 230, atk: 1350 }
        );
        expect(starvedAtk.marginal.scalingStat.key).toBe('atk_');
        expect(starvedAtk.marginal.scalingStat.gainPct).toBeGreaterThan(starvedAtk.marginal.crGainPct * 1.15);
        expect(starvedAtk.msg).toContain(starvedAtk.marginal.scalingStat.fullLabel);
    });

    it('renders visual priority order (#1 first, Cap on 100% CR) with exact % kept inside hover tooltips', () => {
        const skewedHtml = renderCritAdvice(
            { cr: 95, cd: 350, atk: 2100 },
            STANDARD_ATK_CONFIG,
            { baseStats: { atk: 950, hp: 12000, def: 750 } }
        );
        expect(skewedHtml).toContain(t('advice.crit.marginalLabel'));
        expect(skewedHtml).toContain('#1');
        // Exact % numbers appear inside showGlobalTooltip(...) attributes rather than raw pill display
        expect(skewedHtml).toContain('showGlobalTooltip');
        expect(skewedHtml).toContain('width:100%; height:100%; background:var(--status-success)');
        // First pill appears before second pill in priority order (CR > CD for 95/350)
        const pillsSection = skewedHtml.slice(skewedHtml.indexOf(t('advice.crit.marginalLabel')));
        expect(pillsSection.indexOf(`>${t('advice.crit.shortCR')}<`)).toBeLessThan(pillsSection.indexOf(`>${t('advice.crit.shortCD')}<`));

        const cappedHtml = renderCritAdvice({ cr: 100, cd: 220 }, STANDARD_ATK_CONFIG, null);
        const cappedPills = cappedHtml.slice(cappedHtml.indexOf(t('advice.crit.marginalLabel')));
        expect(cappedPills).toContain(`>${t('advice.crit.rankMax')}<`);
        expect(cappedPills.indexOf(`>${t('advice.crit.shortCD')}<`)).toBeLessThan(cappedPills.indexOf(`>${t('advice.crit.shortCR')}<`));
    });
});
