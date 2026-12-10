import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { FetchArt } from './image.js';
import { getCoverJpeg, processImage } from './image.js';
import { Jimp } from './jimp.js';
import type { SubsonicAPI, SubsonicConfig } from './subsonic.js';

const CONFIG = {
    url: 'http://upstream',
    username: 'u',
    password: 'p',
    apiVersion: '1.16.1',
    client: 'test',
    transcodeFormat: 'mp3',
    transcodeBitrate: 256,
} as SubsonicConfig;
const api = {} as unknown as SubsonicAPI;

async function makePng(width: number, height: number): Promise<Buffer> {
    const image = new Jimp({ width, height });
    return image.getBuffer('image/png');
}

async function dimsOf(jpeg: Buffer): Promise<{ width: number; height: number }> {
    const image = await Jimp.read(jpeg);
    return { width: image.width, height: image.height };
}

test('processImage encodes to jpeg', async () => {
    const jpeg = await processImage(await makePng(100, 100), { width: 120, height: 120 });
    assert.deepEqual(jpeg.subarray(0, 3), Buffer.from([0xff, 0xd8, 0xff]));
});

test('processImage respects aspect ratio within the target box', async () => {
    const jpeg = await processImage(await makePng(200, 100), { width: 120, height: 120 });
    assert.deepEqual(await dimsOf(jpeg), { width: 120, height: 60 });
});

test('processImage fits a square source into a tall target', async () => {
    const jpeg = await processImage(await makePng(100, 100), { width: 50, height: 100 });
    assert.deepEqual(await dimsOf(jpeg), { width: 50, height: 50 });
});

test('processImage converts webp to jpeg', async () => {
    const src = new Jimp({ width: 200, height: 100 });
    const webp = await src.getBuffer('image/webp');
    const jpeg = await processImage(webp, { width: 120, height: 120 });
    assert.deepEqual(jpeg.subarray(0, 3), Buffer.from([0xff, 0xd8, 0xff]));
    assert.deepEqual(await dimsOf(jpeg), { width: 120, height: 60 });
});

test('getCoverJpeg returns null when there is no art', async () => {
    const fetchArt: FetchArt = async () => null;
    assert.equal(await getCoverJpeg(api, CONFIG, 'none', { width: 120, height: 120 }, fetchArt), null);
});

test('getCoverJpeg coalesces concurrent requests into one conversion', async () => {
    const png = await makePng(200, 100);
    let calls = 0;
    const fetchArt: FetchArt = async () => {
        calls++;
        await new Promise((resolve) => setTimeout(resolve, 20));
        return { buf: png, contentType: 'image/png' };
    };
    const [a, b] = await Promise.all([
        getCoverJpeg(api, CONFIG, 'single', { width: 120, height: 120 }, fetchArt),
        getCoverJpeg(api, CONFIG, 'single', { width: 120, height: 120 }, fetchArt),
    ]);
    assert.equal(calls, 1);
    assert.ok(a);
    assert.ok(b);
    assert.deepEqual(a, b);
});

test('getCoverJpeg serves subsequent requests from cache', async () => {
    const png = await makePng(100, 100);
    let calls = 0;
    const fetchArt: FetchArt = async () => {
        calls++;
        return { buf: png, contentType: 'image/png' };
    };
    await getCoverJpeg(api, CONFIG, 'cached', { width: 120, height: 120 }, fetchArt);
    const cached = await getCoverJpeg(api, CONFIG, 'cached', { width: 120, height: 120 }, fetchArt);
    assert.equal(calls, 1);
    assert.ok(cached);
});

test('cache key includes width and height', async () => {
    const png = await makePng(100, 100);
    let calls = 0;
    const fetchArt: FetchArt = async () => {
        calls++;
        return { buf: png, contentType: 'image/png' };
    };
    await getCoverJpeg(api, CONFIG, 'sizes', { width: 120, height: 120 }, fetchArt);
    await getCoverJpeg(api, CONFIG, 'sizes', { width: 300, height: 300 }, fetchArt);
    assert.equal(calls, 2);
});
