import {type AnimatedSprite, Ticker} from "pixi.js";
import PF from "pathfinding";
import {CHARACTER_SCALE, GRID_SIZE} from "../utils/constants.ts";

interface MovingSprite extends AnimatedSprite {
    isMoving?: boolean;
    _moveTicker?: import('pixi.js').Ticker;
}

export function moveCharacter(
    sprite: MovingSprite,
    grid: number[][],
    targetX: number,
    targetY: number,
    onArrival: () => void
) {
    if (sprite.isMoving) {
        console.log("Character is already moving");
        return;
    }
    sprite.isMoving = true;
    const finder = new PF.AStarFinder({ allowDiagonal: true, dontCrossCorners: true });

    const startX = Math.floor(sprite.x / GRID_SIZE);
    const startY = Math.floor(sprite.y / GRID_SIZE);
    const endX = Math.floor(targetX / GRID_SIZE);
    const endY = Math.floor(targetY / GRID_SIZE);

    const gridClone = new PF.Grid(grid);
    const path = finder.findPath(startX, startY, endX, endY, gridClone);

    if (path.length === 0) {
        console.log("No path found");
        return;
    }

    let stepIndex = 0;
    const speed = 2;
    let [gridX, gridY] = path[stepIndex];
    let targetPxX = gridX * GRID_SIZE + GRID_SIZE / 2;
    let targetPxY = gridY * GRID_SIZE + GRID_SIZE / 2;

    startCharacterAnimation(sprite, true);

    const ticker = new Ticker();
    (sprite as MovingSprite)._moveTicker = ticker;
    ticker.add(() => {
        const dx = targetPxX - sprite.x;
        const dy = targetPxY - sprite.y;
        const distance = Math.hypot(dx, dy);

        if (distance < speed) {
            sprite.x = targetPxX;
            sprite.y = targetPxY;
            stepIndex++;
            if (stepIndex >= path.length) {
                ticker.stop();
                if ((sprite as MovingSprite)._moveTicker === ticker) {
                    delete (sprite as MovingSprite)._moveTicker;
                }
                startCharacterAnimation(sprite, false);
                sprite.isMoving = false;
                onArrival();
                return;
            }

            [gridX, gridY] = path[stepIndex];
            targetPxX = gridX * GRID_SIZE + GRID_SIZE / 2;
            targetPxY = gridY * GRID_SIZE + GRID_SIZE / 2;
        } else {
            const angle = Math.atan2(dy, dx);
            sprite.scale.x = (angle > Math.PI / 4 && angle < 3 * Math.PI / 4) || (angle < -Math.PI / 4 && angle > -3 * Math.PI / 4)
                ? sprite.scale.x
                : angle > -Math.PI / 4 && angle < Math.PI / 4 ? -CHARACTER_SCALE : CHARACTER_SCALE;

            // const label = sprite.getChildByName?.("nameLabel") as Text | undefined;
            // if (label) {
            //     const parentSign = sprite.scale.x < 0 ? -1 : 1;
            //      const parentAbs = Math.abs(sprite.scale.x) || 1;
            //      label.scale.set(1 / parentAbs * (parentSign < 0 ? -1 : 1), 1 / parentAbs);
            //      label.scale.x = parentSign < 0 ? -1 : 1;
            // }

            sprite.x += (dx / distance) * speed;
            sprite.y += (dy / distance) * speed;
        }
    });

    ticker.start();
}

export function startCharacterAnimation(sprite: AnimatedSprite, isWalking: boolean) {
    if (isWalking && !sprite.playing) sprite.play();
    else if (!isWalking) sprite.gotoAndStop(0);
}