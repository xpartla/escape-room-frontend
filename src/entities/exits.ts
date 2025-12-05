import {Sprite, type Texture} from "pixi.js";
import {GRID_SIZE} from "../utils/constants.ts";


export function createExitSprite(
    texture: Texture,
    gridX: number,
    gridY: number,
    onClick: () => void
): Sprite {
    const sprite = new Sprite(texture);
    sprite.anchor.set(0.5);
    sprite.scale.set(1);
    sprite.x = gridX * GRID_SIZE + GRID_SIZE / 2;
    sprite.y = gridY * GRID_SIZE + GRID_SIZE / 2;
    sprite.eventMode = "static";
    sprite.cursor = "pointer";
    sprite.on("pointerdown", onClick);
    return sprite;
}