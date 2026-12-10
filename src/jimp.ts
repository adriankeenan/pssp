import { createJimp } from '@jimp/core';
import webp from '@jimp/wasm-webp';
import { defaultFormats, defaultPlugins } from 'jimp';

export const Jimp = createJimp({
    formats: [...defaultFormats, webp],
    plugins: defaultPlugins,
});
