import {AnimatedSprite, type Texture} from "pixi.js"
import {CHARACTER_SCALE, GRID_SIZE} from "../utils/constants.ts";


export function createCharacter(
    walkingFrames: Texture[],
    pixelX: number,
    pixelY: number,
    onSelect: () => void
): AnimatedSprite {
    const sprite = new AnimatedSprite(walkingFrames);
    sprite.anchor.set(0.5);
    sprite.scale.set(CHARACTER_SCALE);
    sprite.animationSpeed = 0.15;
    sprite.loop = true;

    sprite.x = pixelX * GRID_SIZE + GRID_SIZE / 2;
    sprite.y = pixelY * GRID_SIZE + GRID_SIZE / 2;

    sprite.eventMode = "static";
    sprite.cursor = "pointer";
    sprite.on("pointerdown", onSelect);

    return sprite;
}
