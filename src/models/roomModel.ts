export type Position = { texture: string, x: number; y: number };
export type Wall = { texture: string, x: number; y: number; width: number; height: number };

export type roomModel = {
    characterStartPositions: Position[];
    exitPositions: Position[];
    walls: Wall[];
    taskPositions: Position[];
    obstaclePositions: Position[];
};
