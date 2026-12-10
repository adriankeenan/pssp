import { createJimp } from '@jimp/core';
import webp from '@jimp/wasm-webp';
import { defaultFormats, defaultPlugins } from 'jimp';
import { LRUCache } from 'lru-cache';
import type { SubsonicAPI, SubsonicConfig } from './subsonic.js';
import { getCoverArt } from './subsonic.js';

export const Jimp = createJimp({
    formats: [...defaultFormats, webp],
    plugins: defaultPlugins,
});

export interface Size {
    width: number;
    height: number;
}

export type FetchArt = (
    api: SubsonicAPI,
    config: SubsonicConfig,
    imageId: string,
    size: number,
) => Promise<{ buf: Buffer; contentType: string } | null>;

interface FetchContext {
    api: SubsonicAPI;
    config: SubsonicConfig;
    imageId: string;
    size: Size;
    fetchArt: FetchArt;
}

export async function processImage(buf: Buffer, size: Size): Promise<Buffer> {
    const image = await Jimp.read(buf);
    image.scaleToFit({ w: size.width, h: size.height });
    // Force baseline (non-progressive) JPEG: the PSP's image renderer can't decode progressive JPEG.
    return image.getBuffer('image/jpeg', { quality: 90, progressive: false });
}

const cache = new LRUCache<string, Buffer, FetchContext>({
    max: 100,
    ttl: 10 * 60_000,
    fetchMethod: async (_key, _stale, { context: { api, config, imageId, size, fetchArt } }) => {
        const art = await fetchArt(api, config, imageId, Math.max(size.width, size.height));
        if (!art) {
            return undefined;
        }
        return processImage(art.buf, size);
    },
});

export async function getCoverJpeg(
    api: SubsonicAPI,
    config: SubsonicConfig,
    imageId: string,
    size: Size,
    fetchArt: FetchArt = getCoverArt,
): Promise<Buffer | null> {
    const value = await cache.fetch(`${imageId}:${size.width}x${size.height}`, {
        context: { api, config, imageId, size, fetchArt },
    });
    return value ?? null;
}
