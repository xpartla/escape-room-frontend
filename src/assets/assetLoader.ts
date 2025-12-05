import {Assets, SCALE_MODES, type Texture} from "pixi.js";

export async function loadTextures(paths: string[]) {
    const textures: Record<string, Texture> = {};
    await Promise.all(paths.map(async (p) => {
        const texture = await Assets.load(p);
        texture.baseTexture.scaleMode = SCALE_MODES.NEAREST;

        const name = p.split("/").pop()!.split(".")[0];
        textures[name] = texture;
    }));
    return textures;
}
