import {Sprite, Texture} from "pixi.js";
import {PIN_SCALE} from "../utils/constants.ts";

export function createTaskPin(
    texture: Texture,
    x: number,
    y: number,
    onClick: () => void
): Sprite {
    const pin = new Sprite(texture);
    pin.anchor.set(0.5);
    pin.scale.set(PIN_SCALE);
    pin.x = x;
    pin.y = y;
    pin.eventMode = "static";
    pin.cursor = "pointer";
    pin.on("pointerdown", onClick);
    return pin;
}