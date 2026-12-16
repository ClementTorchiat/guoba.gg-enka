import { describe, it, expect, vi, afterEach } from 'vitest';
import { ALL } from '../src/pages/api/[...route].ts';

const originalCaches = (globalThis as any).caches;

afterEach(() => {
    vi.restoreAllMocks();
    if (originalCaches === undefined) {
        delete (globalThis as any).caches;
    } else {
        (globalThis as any).caches = originalCaches;
    }
});

describe('API /api/player/:uid — Cloudflare Edge Cache & ExecutionContext', () => {
    it('succeeds and passes putPromise to runtime.ctx.waitUntil when Cloudflare caches.default is active', async () => {
        const mockPut = vi.fn().mockResolvedValue(undefined);
        const mockMatch = vi.fn().mockResolvedValue(undefined);
        (globalThis as any).caches = {
            default: { match: mockMatch, put: mockPut }
        };

        const enkaPayload = {
            ttl: 60,
            playerInfo: { nickname: 'TestPlayer' },
            avatarInfoList: []
        };

        vi.spyOn(globalThis, 'fetch').mockResolvedValue(
            new Response(JSON.stringify(enkaPayload), {
                status: 200,
                headers: { 'Content-Type': 'application/json' }
            })
        );

        const waitUntil = vi.fn();
        const request = new Request('https://guoba.clement-torchiat.fr/api/player/704449686?includeEnka=1');
        const res = await ALL({
            request,
            locals: {
                runtime: {
                    env: {},
                    ctx: { waitUntil }
                }
            }
        } as any);

        expect(res.status).toBe(200);
        const json = await res.json();
        expect(json.status).toBe('succès');
        expect(json.enkaData).toEqual(enkaPayload);
        expect(mockMatch).toHaveBeenCalledTimes(1);
        expect(mockPut).toHaveBeenCalledTimes(1);
        expect(waitUntil).toHaveBeenCalledTimes(1);
    });

    it('does not return 500 when caches.default exists but runtime.ctx is missing', async () => {
        const mockPut = vi.fn().mockResolvedValue(undefined);
        const mockMatch = vi.fn().mockResolvedValue(undefined);
        (globalThis as any).caches = {
            default: { match: mockMatch, put: mockPut }
        };

        const enkaPayload = {
            ttl: 60,
            playerInfo: { nickname: 'TestPlayer' },
            avatarInfoList: []
        };

        vi.spyOn(globalThis, 'fetch').mockResolvedValue(
            new Response(JSON.stringify(enkaPayload), {
                status: 200,
                headers: { 'Content-Type': 'application/json' }
            })
        );

        const request = new Request('https://guoba.clement-torchiat.fr/api/player/704449686?includeEnka=1');
        const res = await ALL({
            request,
            locals: {
                runtime: {
                    env: {}
                }
            }
        } as any);

        expect(res.status).toBe(200);
        const json = await res.json();
        expect(json.status).toBe('succès');
        expect(json.enkaData).toEqual(enkaPayload);
        expect(mockPut).toHaveBeenCalledTimes(1);
    });
});
