import {useEffect, useRef, useState} from "react";
import { motion } from "framer-motion";
import {
    AnimatedSprite,
    type Application,
    Assets,
    Container, Graphics,
    Sprite,
    Spritesheet,
    Text, type Texture
} from "pixi.js";

import {useRooms} from "../data/useRooms.ts"
import {createCharacter} from "../entities/characters";
import {createTaskPin} from "../entities/tasks";
import {createExitSprite} from "../entities/exits";

import {GRID_SIZE, VIRTUAL_HEIGHT, VIRTUAL_WIDTH} from "../utils/constants";
import {initApp} from "./appInitializer.ts";
import {loadTextures} from "../assets/assetLoader.ts";
import {moveCharacter} from "./gameLoop.ts";

import {TaskModal} from "../components/TaskModal.tsx"
// import {ParticleEffects} from "../components/ParticleEffects.tsx"
import {useTasks} from "../data/useTasks.ts";
import {useTaskProgress} from "../data/useTaskProgress.ts";
import { writeLeaderboard } from "../data/writeLeaderboard.ts";

const apiUrl = import.meta.env.VITE_API_URL;
const MAX_ROUNDS = 3;

interface GameCanvasProps {
    players: {id: number, name: string, x?: number, y?: number}[];
    connection: signalR.HubConnection | null;
    playerId: number;
    sessionId: number;
    completedTasks: number[];
    startedTasks: {[taskId: number]: string};
    onTotalElapsedChange?: (time: number) => void;
    onGameOver: () => void;
    leaderId: number;
    onSessionElapsedChange?: (time: number) => void;
    completedTaskTimes: { [taskId: number]: string };
    sessionStartedAt?: string | null;
    totalTaskTime?: number;
    showToast?: (message: string) => void;
    onLevelChange?: (level: number) => void;
}

interface MovingSprite extends AnimatedSprite {
    isMoving?: boolean;
}

interface ExitSprite extends Sprite {
    originalTextureKey: string;
}

type Task = {
    id: number;
    question: string;
    choices: { id: number; text: string }[];
};

export const GameCanvas = ({players, connection, playerId, sessionId, completedTasks, startedTasks, onTotalElapsedChange, onGameOver, leaderId, onSessionElapsedChange, completedTaskTimes, sessionStartedAt, totalTaskTime, showToast, onLevelChange}: GameCanvasProps) => {
    const canvasRef = useRef<HTMLDivElement>(null);
    const [round, setRound] = useState(0);

    const [pixiReady, setPixiReady] = useState(false);
    const playerSpritesRef = useRef<Map<number, AnimatedSprite>>(new Map());
    const myCharacterRef = useRef<MovingSprite | null>(null);
    const [isModalOpen, setModalOpen] = useState(false);
    const [currentTask, setCurrentTask] = useState<{id: number, question: string; choices: { id: number; text: string }[]} | null>(null);
    // const [showParticles, setShowParticles] = useState(false);
    // const [particlePosition, setParticlePosition] = useState({ x: 0, y: 0 });
    const safeRound = Math.min(round, MAX_ROUNDS - 1);
    const { tasks, error, loading } = useTasks(sessionId, safeRound) as {
        tasks: Task[];
        error: Error;
        loading: boolean;
    };
    const {room, error: roomError } = useRooms("room1", round);
    const characterSheetRef = useRef<Spritesheet | null>(null);
    const sceneRef = useRef<Container | null>(null);
    const gridRef = useRef<number[][]>([]);
    const taskProgress = useTaskProgress(sessionId, true);
    const allTasksCompleted = taskProgress.completed >= taskProgress.all && taskProgress.all > 0;
    const allTasksCompletedRef = useRef(allTasksCompleted);
    const taskPinRefs = useRef<Record<number, Sprite>>({});

    const [notifications, setNotifications] = useState<string[]>([]);
    const [currentNotification, setCurrentNotification] = useState<string | null>(null);
    const hideTimerRef = useRef<number | null>(null);
    const [elapsed, setElapsed] = useState<number>(0);
    const [, setTotalElapsed] = useState<number>(0);
    const completedDurationsRef = useRef<Record<number, number>>({});
    const appRef = useRef<Application | null>(null);
    const [sessionStart, setSessionStart] = useState<number | null>(null);
    const [, setSessionElapsed] = useState<number>(0);
    const [isTransitioning, setIsTransitioning] = useState(false);
    const [transitionText, setTransitionText] = useState("");
    const [showTutorial, setShowTutorial] = useState(true);
    const statusTexturesRef = useRef<Record<string, Texture> | null>(null);
    const openExitTexturesRef = useRef<Record<string, Texture>>({});
    const exitTexturesRef = useRef<Record<string, Texture>>({});


    const pushNotification = (message: string) => {
        if (showToast) showToast(message);
        else setNotifications(prev => [...prev, message]);
    };

    useEffect(() => {
        if (round > 0) setShowTutorial(false);
    }, [round]);

    useEffect(() => {
        if (onLevelChange) {
            onLevelChange(round + 1);
        }
    }, [round, onLevelChange]);

    useEffect(() => {
        if (!showTutorial) return;
        const timer = setTimeout(() => setShowTutorial(false), 10000);
        return () => clearTimeout(timer);
    }, [showTutorial]);

    useEffect(() => {
        const seen = localStorage.getItem("tutorialSeen");
        if (seen) setShowTutorial(false);
    }, []);

    useEffect(() => {
        if (!showTutorial) localStorage.setItem("tutorialSeen", "true");
    }, [showTutorial]);

    useEffect(() => {
        if (!sessionStart && Object.keys(startedTasks).length > 0) {
            setSessionStart(Date.now());
        }
    }, [startedTasks, sessionStart]);

    useEffect(() => {
        if (sessionStartedAt) {
            setSessionStart(new Date(sessionStartedAt).getTime());
        }
    }, [sessionStartedAt]);


    useEffect(() => {
        if (!sessionStart) return;

        const interval = window.setInterval(() => {
            const elapsed = Math.floor((Date.now() - sessionStart) / 1000);
            setSessionElapsed(elapsed);
            if (onSessionElapsedChange) onSessionElapsedChange(elapsed);
        }, 1000);

        return () => clearInterval(interval);
    }, [sessionStart, onSessionElapsedChange]);

    useEffect(() => {
        if (!room) return;
        if (!allTasksCompleted) return;

        const everyoneAtExit = players.every(p =>
            room.exitPositions.some(e => e.x === p.x && e.y === p.y)
        );

        if (everyoneAtExit && playerId === leaderId) {
            const isFinalRound = round + 1 >= MAX_ROUNDS;
            connection?.invoke("ResetRound", sessionId, isFinalRound ? 0 : 5)
                .catch(err => console.error("ResetRound failed", err));
        }
    }, [players, allTasksCompleted, room, connection, sessionId, playerId, leaderId]);



    useEffect(() => {
        let interval: number | null = null;

        const initialSum = Math.floor(totalTaskTime ?? 0);

        const computeSum = () => {
            const now = Date.now();
            let sum = initialSum;

            for (const taskId of completedTasks) {
                const id = Number(taskId);
                const recorded = completedDurationsRef.current[id];
                if (recorded !== undefined) {
                    sum += recorded;
                    continue;
                }

                const startedISO = startedTasks[id];
                const completedISO = completedTaskTimes[id];

                if (startedISO && completedISO) {
                    const dur = Math.min(
                        120,
                        Math.floor(
                            (new Date(completedISO).getTime() - new Date(startedISO).getTime()) / 1000
                        )
                    );
                    completedDurationsRef.current[id] = dur;
                    sum += dur;
                } else if (startedISO && !completedISO) {
                    const dur = Math.min(120, Math.floor((now - new Date(startedISO).getTime()) / 1000));
                    completedDurationsRef.current[id] = dur;
                    sum += dur;
                } else {
                    completedDurationsRef.current[id] = 0;
                }
            }

            for (const [taskIdStr, startedISO] of Object.entries(startedTasks)) {
                const id = Number(taskIdStr);
                if (completedTasks.includes(id)) continue;
                const diff = Math.floor((now - new Date(startedISO).getTime()) / 1000);
                sum += Math.min(diff, 120);
            }

            const rounded = Math.floor(sum);
            setTotalElapsed(rounded);
            if (onTotalElapsedChange) onTotalElapsedChange(sum);
        };

        computeSum();
        interval = window.setInterval(computeSum, 1000);

        return () => {
            if (interval) clearInterval(interval);
        };
    }, [startedTasks, completedTasks, totalTaskTime, onTotalElapsedChange]);

    useEffect(() => {
        if (!connection) return;

        const handleReset = async () => {
            console.log("RoundReset received → starting transition");
            
            setRound(r => {
                const nextRound = r + 1;
                if (nextRound >= MAX_ROUNDS) {
                    destroyScene();
                    if (playerId === leaderId) {
                        writeLeaderboard(sessionId)
                            .then(() => console.log("Leaderboard updated"))
                            .catch(err => console.error("Leaderboard update failed", err));
                    }
                    setSessionElapsed(Math.floor((Date.now() - (sessionStart ?? Date.now())) / 1000));
                    onGameOver();
                    return nextRound;
                }
                
                   setTransitionText(`Entering Room ${nextRound + 1}...`);
                setIsTransitioning(true);
                
                (async () => {
                    await new Promise(resolve => setTimeout(resolve, 800));
                    destroyScene();
                    await new Promise(resolve => setTimeout(resolve, 700));
                    setIsTransitioning(false);
                })();
                
                return nextRound;
            });

            completedDurationsRef.current = {};
            allTasksCompletedRef.current = false;
        };

        connection.on("RoundReset", handleReset);
        return () => connection.off("RoundReset", handleReset);
    }, [connection, playerId, leaderId, sessionId, sessionStart, onGameOver]);


    useEffect(() => {
        if (!currentNotification && notifications.length > 0) {
            const next = notifications[0];
            setCurrentNotification(next);
            setNotifications(prev => prev.slice(1));
        }
    }, [notifications, currentNotification]);

    useEffect(() => {
        if (hideTimerRef.current) {
            window.clearTimeout(hideTimerRef.current);
            hideTimerRef.current = null;
        }

        if (currentNotification) {
            hideTimerRef.current = window.setTimeout(() => {
                setCurrentNotification(null);
                hideTimerRef.current = null;
            }, 3000);
        }

        return () => {
            if (hideTimerRef.current) {
                window.clearTimeout(hideTimerRef.current);
                hideTimerRef.current = null;
            }
        };
    }, [currentNotification]);

    useEffect(() => {
        if (allTasksCompleted && !allTasksCompletedRef.current) {
            allTasksCompletedRef.current = true;
            pushNotification("🏁 All tasks completed! The exit (elevator) is open.");
        }
    }, [allTasksCompleted]);

    useEffect(() => {
        allTasksCompletedRef.current = allTasksCompleted;
    }, [allTasksCompleted]);


    useEffect(() => {
        let interval: number | null = null;
        if (currentTask && startedTasks[currentTask.id]) {
            const startedAt = new Date(startedTasks[currentTask.id]).getTime();
            interval = window.setInterval(() => {
                setElapsed(
                    Math.min(120, Math.floor((Date.now() - startedAt) / 1000))
                );
            }, 1000);
        } else {
            setElapsed(0);
        }
        return () => { if (interval) clearInterval(interval); };
    }, [currentTask, startedTasks]);

    useEffect(() => {
        if (!room || !room.walls || !connection || isTransitioning) return;

        let destroyed = false;

        const runGame = async () => {
            if (!canvasRef.current) return;

            const { app, scene } = await initApp(canvasRef.current);
            if(destroyed) return;
            sceneRef.current = scene;

            appRef.current = app;

            const HEADER_HEIGHT = 60;
            const BOTTOM_BUFFER = 20;
            
            const resizeScene = () => {
                if (!canvasRef.current) return;
                
                const containerWidth = canvasRef.current.clientWidth;
                const containerHeight = canvasRef.current.clientHeight - HEADER_HEIGHT - BOTTOM_BUFFER;
                
                const scaleX = containerWidth / VIRTUAL_WIDTH;
                const scaleY = containerHeight / VIRTUAL_HEIGHT;
                const scale = Math.min(scaleX, scaleY);
                
                scene.scale.set(scale);
                scene.x = (containerWidth - VIRTUAL_WIDTH * scale) / 2;
                scene.y = HEADER_HEIGHT + (containerHeight - VIRTUAL_HEIGHT * scale) / 2;
            };

            resizeScene();
            
            const handleWindowResize = () => {
                   if (!destroyed && sceneRef.current) {
                       resizeScene();
                   }
            };
            
            window.addEventListener('resize', handleWindowResize);
            const uniqueObstacleNames = [...new Set(room.obstaclePositions.map(o => o.texture))];
            const uniqueExitNames = [...new Set(room.exitPositions.map(e => e.texture))];
            const uniqueWallNames = [...new Set(room.walls.map(w => w.texture))];
            const uniqueTaskNames = [...new Set(room.taskPositions.map(t => t.texture))];
            const characterName = "little-man-1";

            const [obstacleTextures, exitTextures, wallTextures, taskTextures] = await Promise.all([
                loadTextures(uniqueObstacleNames.map(name => `/assets/obstacles/${name}.png`)),
                loadTextures(uniqueExitNames.map(name => `/assets/exits/${name}.png`)),
                loadTextures(uniqueWallNames.map(name => `/assets/walls/${name}.png`)),
                loadTextures(uniqueTaskNames.map(name => `/assets/tasks/${name}.png`)),
            ]);

            const statusTextures = await loadTextures([
                "/assets/tasks/pin-progress.png",
                "/assets/tasks/pin-completed.png"
            ]);

            const openExitTextures = await loadTextures([
                "/assets/exits/elevator1o.png",
                "/assets/exits/elevator2o.png",
                "/assets/exits/elevator3o.png",
                "/assets/exits/elevator4o.png"
            ]);

            statusTexturesRef.current = statusTextures;
            openExitTexturesRef.current = openExitTextures;
            exitTexturesRef.current = exitTextures;

            characterSheetRef.current = await Assets.load(`/assets/${characterName}.json`);

            const mapWidth = Math.ceil(VIRTUAL_WIDTH / GRID_SIZE);
            const mapHeight = Math.ceil(VIRTUAL_HEIGHT / GRID_SIZE);
            const grid: number[][] = Array.from({ length: mapHeight }, () => Array(mapWidth).fill(0));
            gridRef.current = grid;

            {
                const baseColor = 0xE4EAF0;
                const detailColor = 0xCCD2D8;


                for (let gy = 0; gy < mapHeight; gy++) {
                    for (let gx = 0; gx < mapWidth; gx++) {
                        const bg = new Graphics();
                        bg.beginFill(baseColor);
                        bg.drawRect(0, 0, GRID_SIZE, GRID_SIZE);
                        bg.endFill();
                        bg.x = gx * GRID_SIZE;
                        bg.y = gy * GRID_SIZE;
                        scene.addChild(bg);


                        if (grid[gy][gx] === 0) {
                            const inset = new Graphics();
                            const insetSize = GRID_SIZE * 0.8;
                            const offset = (GRID_SIZE - insetSize) / 2;

                            inset.beginFill(detailColor);
                            inset.drawRect(0, 0, insetSize, insetSize);
                            inset.endFill();
                            inset.x = gx * GRID_SIZE + offset;
                            inset.y = gy * GRID_SIZE + offset;
                            scene.addChild(inset);
                        }
                    }
                }
            }

            const borderTexture = wallTextures[Object.keys(wallTextures)[0]];
            if (borderTexture) {
                for (let y = -10; y < mapHeight + 10; y++) {
                    const sprite = Sprite.from(borderTexture);
                    sprite.width = GRID_SIZE;
                    sprite.height = GRID_SIZE;
                    sprite.x = -GRID_SIZE;
                    sprite.y = y * GRID_SIZE;
                    // sprite.tint = 0x666666;
                    scene.addChild(sprite);
                }

                for (let y = -10; y < mapHeight + 10; y++) {
                    const sprite = Sprite.from(borderTexture);
                    sprite.width = GRID_SIZE;
                    sprite.height = GRID_SIZE;
                    sprite.x = mapWidth * GRID_SIZE;
                    sprite.y = y * GRID_SIZE;
                    // sprite.tint = 0x666666;
                    scene.addChild(sprite);
                }
            }

            // --- Add walls ---
            room.walls.forEach(wall => {
                for (let y = 0; y < wall.height; y++) {
                    for (let x = 0; x < wall.width; x++) {
                        const sprite = Sprite.from(wallTextures[wall.texture]);
                        sprite.width = GRID_SIZE;
                        sprite.height = GRID_SIZE;
                        sprite.x = (wall.x + x) * GRID_SIZE;
                        sprite.y = (wall.y + y) * GRID_SIZE;
                        scene.addChild(sprite);
                        const gx = wall.x + x;
                        const gy = wall.y + y;
                        if (gy < grid.length && gx < grid[0].length) grid[gy][gx] = 1;
                    }
                }
            });

            // --- Add obstacles ---
            room.obstaclePositions.forEach(({ texture, x, y }) => {
                const sprite = Sprite.from(obstacleTextures[texture]);
                sprite.anchor.set(0.5);
                sprite.scale.set(0.8);
                sprite.x = x * GRID_SIZE + GRID_SIZE / 2;
                sprite.y = y * GRID_SIZE + GRID_SIZE / 2;
                scene.addChild(sprite);
                if (y < grid.length && x < grid[0].length) grid[y][x] = 1;
            });

            // --- Add exits ---
            room.exitPositions.forEach(({ texture, x, y }) => {
                const exitSprite = createExitSprite(exitTextures[texture], x, y, () => {
                    if (!allTasksCompletedRef.current){
                        return;
                    }
                    const localSprite = myCharacterRef.current;
                    if (localSprite) {
                        const gx = x;
                        const gy = y;

                        connection?.invoke("SendMovement", sessionId, playerId, gx, gy)
                            .catch(err => console.error("Failed to send movement:", err));

                        moveCharacter(localSprite, gridRef.current, exitSprite.x, exitSprite.y, () => {
                            console.log("Reached exit");
                        });
                    }
                }) as ExitSprite;

                exitSprite.name = "exit";
                exitSprite.originalTextureKey = texture;
                // exitSprite.alpha = allTasksCompleted ? 1 : 0.5;
                // exitSprite.tint = allTasksCompleted ? 0xffffff : 0xED4207;
                scene.addChild(exitSprite);
            });

            // --- Add tasks ---
            if (tasks.length > 0) {
                const positions = room.taskPositions || [];
                const tasksForRoom = tasks.slice(round * 5, round * 5 + 5);

                tasksForRoom.forEach((task, i) => {
                    const pos = positions[i];
                    if (!pos) return;

                    const pin = createTaskPin(taskTextures[pos.texture], pos.x, pos.y, () => {
                        const localSprite = myCharacterRef.current;
                        if (!localSprite) return;

                        // grid coords
                        const gx = Math.round((pos.x - GRID_SIZE / 2) / GRID_SIZE);
                        const gy = Math.round((pos.y - GRID_SIZE / 2) / GRID_SIZE);

                        connection?.invoke("SendMovement", sessionId, playerId, gx, gy)
                            .catch(err => console.error("Failed to send movement:", err));

                        const targetPixelX = gx * GRID_SIZE + GRID_SIZE / 2;
                        const targetPixelY = gy * GRID_SIZE + GRID_SIZE / 2;

                        moveCharacter(localSprite, gridRef.current, targetPixelX, targetPixelY, () => {
                            localSprite.isMoving = false;
                            setTimeout(() => {
                                setCurrentTask(task);
                                setModalOpen(true);
                                connection?.invoke(
                                    "BroadcastTaskStarted",
                                    sessionId,
                                    task.id,
                                    new Date().toISOString()
                                ).catch(err => console.error("Failed to broadcast task start:", err));
                            }, 0);
                        });
                    });

                    if (completedTasks.includes(task.id)) {
                        pin.texture = statusTextures["pin-completed"];
                        pin.alpha = 1;
                        pin.eventMode = "none";
                    } else if (startedTasks[task.id]) {
                        pin.texture = statusTextures["pin-progress"];
                        pin.alpha = 1;
                        pin.eventMode = "static";
                    }

                    taskPinRefs.current[task.id] = pin;
                    scene.addChild(pin);
                });
            }

            resizeScene();
            setPixiReady(true);

            return () => {
                window.removeEventListener("resize", handleWindowResize);
                destroyed = true;
                app.destroy(true, { children: true });
            };
        };

        runGame();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [connection, playerId, room, sessionId, tasks, round, isTransitioning]);

    // useEffect(() => {
    //     if (!sessionId) return;
    //     seedSessionTasks(sessionId, 5);
    // }, [sessionId]);
    const destroyScene = () => {
        try {
            playerSpritesRef.current.forEach(sprite => {
                const ms = sprite as typeof sprite & { _moveTicker?: import('pixi.js').Ticker };
                if (ms._moveTicker) {
                    ms._moveTicker.stop();
                    ms._moveTicker.destroy();
                    delete ms._moveTicker;
                }
            });
            if (appRef.current) {
                appRef.current.destroy(true, { children: true });
                if (canvasRef.current) canvasRef.current.innerHTML = "";
            }
        } catch (err) {
            console.warn("Error destroying scene/app", err);
        } finally {
            appRef.current = null;
            sceneRef.current = null;
            playerSpritesRef.current.clear();
            taskPinRefs.current = {};
            myCharacterRef.current = null;
            setPixiReady(false);
        }
    };

    useEffect(() => {
        if (!sceneRef.current) return;

        sceneRef.current.children.forEach(child => {
            if (child.name !== "exit") return;
            const exit = child as ExitSprite;

            if (allTasksCompleted) {
                const key = exit.originalTextureKey;
                exit.texture = openExitTexturesRef.current[`${key}o`];
                exit.alpha = 1;
            } else {
                exit.texture = exitTexturesRef.current[exit.originalTextureKey];
            }
        });
    }, [allTasksCompleted]);



    useEffect(() => {
        if (!pixiReady || players.length === 0 || !sceneRef.current) return;

        const scene = sceneRef.current;

        players.forEach(player => {
            let sprite = playerSpritesRef.current.get(player.id);
            if (!characterSheetRef.current) return;

            const walkingFrames = Object.keys(characterSheetRef.current.textures)
                .sort((a, b) => {
                    const numA = parseInt(a.match(/\d+/)?.[0] ?? "0", 10);
                    const numB = parseInt(b.match(/\d+/)?.[0] ?? "0", 10);
                    return numA - numB;
                })
                .map(key => characterSheetRef.current!.textures[key])
                .filter(Boolean);

            if (!sprite) {
                sprite = createCharacter(
                    walkingFrames,
                    player.x ?? 10,
                    player.y ?? 10,
                    () => {
                        if (player.id === playerId) {
                            myCharacterRef.current = sprite ?? null;
                        }
                    }
                );
                sprite.name = `player-${player.id}`;
                sprite.anchor.set(0.5);
                scene.addChild(sprite);
                playerSpritesRef.current.set(player.id, sprite);
                if (player.id === playerId) {
                    myCharacterRef.current = sprite;
                }

                const nameText = new Text(player.name, {
                    fontSize: 38,
                    fill: player.id === playerId ? 0x17b648 : 0x2b2b2b,
                    fontWeight: "bold",
                });
                nameText.name = `nameLabel-${player.id}`;
                nameText.anchor.set(0.5);
                nameText.roundPixels = true;
                scene.addChild(nameText);
            } else {
                const targetX = (player.x ?? 10) * GRID_SIZE + GRID_SIZE / 2;
                const targetY = (player.y ?? 10) * GRID_SIZE + GRID_SIZE / 2;
                if (player.id !== playerId) {
                    moveCharacter(sprite, gridRef.current, targetX, targetY, () => {});
                }
            }
        });

        const updateLabels = () => {
            playerSpritesRef.current.forEach((sprite, id) => {
                const label = scene.getChildByName(`nameLabel-${id}`) as Text | undefined;
                if (!label) return;

                label.x = sprite.x;
                label.y = sprite.y + sprite.height / 2 + 4;

                const parentAbs = Math.abs(sprite.scale.x) || 1;
                label.scale.set(1 / parentAbs, 1 / parentAbs);
            });
        };

        appRef.current?.ticker.add(updateLabels);


        return () => {
            appRef.current?.ticker.remove(updateLabels);
        };
    }, [players, pixiReady, playerId]);

    useEffect(() => {
        if (!pixiReady || tasks.length === 0) return;

        completedTasks.forEach(taskId => {
            const pin = taskPinRefs.current[taskId];
            if (pin && statusTexturesRef.current) {
                pin.texture = statusTexturesRef.current["pin-completed"];
                pin.alpha = 1;
                pin.eventMode = "none";
            }
        });
    }, [completedTasks, tasks, pixiReady]);

    useEffect(() => {
        if (!pixiReady || tasks.length === 0) return;

        Object.keys(startedTasks).forEach(taskIdStr => {
            const taskId = Number(taskIdStr);
            if (completedTasks.includes(taskId)) return;

            const pin = taskPinRefs.current[taskId];
            if (pin && statusTexturesRef.current) {
                pin.texture = statusTexturesRef.current["pin-progress"];
                pin.alpha = 1;
                pin.eventMode = "static";
            }
        });
    }, [startedTasks, completedTasks, tasks, pixiReady]);


    if (error) {
        return (
            <div style={{ color: "red", padding: "1rem" }}>
                Failed to load tasks: {error.message}
            </div>
        );
    }
    if (roomError) {
        return <div style={{ color: "red", padding: "1rem" }}>Failed to load room: {roomError.message}</div>;
    }
    if (loading) {
        return <div style={{ color: "white" }}>Loading tasks…</div>;
    }
    return (
        <>
            <div ref={canvasRef} style={{ width: "100%", height: "100%", overflow: "hidden" }} />
            {currentNotification && (
                <div
                    key={currentNotification}
                    style={{
                        position: "absolute",
                        top: "50%",
                        left: "50%",
                        transform: "translate(-50%, -50%)",
                        backgroundColor: "rgba(0,0,0,0.85)",
                        color: "#fff",
                        padding: "14px 28px",
                        borderRadius: "12px",
                        fontSize: "20px",
                        pointerEvents: "none",
                        zIndex: 9999,
                        opacity: 1,
                        transition: "opacity 0.35s ease",
                        textAlign: "center",
                        whiteSpace: "nowrap",
                    }}
                >
                    {currentNotification}
                </div>
            )}
            <TaskModal
                isOpen={isModalOpen}
                question={currentTask?.question || ""}
                choices={currentTask?.choices || []}
                elapsedTime={elapsed}
                onSubmit={async (selectedId) => {
                    if (!currentTask) return;
                    try{
                        await fetch(`${apiUrl}/sessions/${sessionId}/tasks/${currentTask.id}/start`, {
                            method: "POST"
                        });
                        // connection?.invoke("BroadcastTaskStarted", sessionId, currentTask.id, new Date().toISOString())
                        //     .catch(err => console.error("Failed to broadcast start", err));

                        const res = await fetch(`${apiUrl}/tasks/get-correct-answer/${currentTask.id}`);
                        if (!res.ok) {
                            throw new Error("Failed to get correct answer");
                        }
                        const data = await res.json();
                        console.log("answer index: ", selectedId);
                        console.log("correct index: ", data.answerId);
                        if (selectedId !== data.answerId) {
                            console.log("wrong answer");
                            pushNotification("❌ Wrong answer! You were sent back to spawn.");

                            const localSprite = myCharacterRef.current;
                            if (localSprite) {
                                const spawnX = Math.floor(Math.random() * (14-7+1)) +7;
                                const spawnY = 10;

                                const targetX = spawnX * GRID_SIZE + GRID_SIZE / 2;
                                const targetY = spawnY * GRID_SIZE + GRID_SIZE / 2;

                                moveCharacter(localSprite, gridRef.current, targetX, targetY, () => {
                                    console.log("player moved to spawn");
                                });

                                connection?.invoke("SendMovement", sessionId, playerId, spawnX, spawnY)
                                    .catch(err => console.error("failed to send movement", err));
                                console.log("coords: ", spawnX, spawnY);

                            }
                        }
                        else {
                            console.log("correct answer");
                            await fetch(`${apiUrl}/sessions/${sessionId}/tasks/${currentTask.id}/complete`, {
                                method: "POST"
                            });
                            const startedISO = startedTasks[currentTask.id];
                            if (startedISO) {
                                completedDurationsRef.current[currentTask.id] = Math.min(120, Math.floor((Date.now() - new Date(startedISO).getTime()) / 1000));
                            }
                            pushNotification("✅ Task completed!");

                            // setParticlePosition({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
                            // setShowParticles(true);

                            connection?.invoke("CompleteTask", sessionId, currentTask.id, playerId)
                                .catch(err => console.error("Failed to notify task completion:", err));

                            const completedPin = taskPinRefs.current[currentTask.id];
                            if (completedPin) {
                                completedPin.eventMode = "none";
                            }

                        }
                    }
                    catch(err) {
                        console.error("error validating answer: ", err);
                    }
                    setModalOpen(false);
                }}
                onClose={() => setModalOpen(false)}
            />
            {isTransitioning && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.9 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1 }}
                    style={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        width: "100%",
                        height: "100%",
                        background: "black",
                        color: "white",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "32px",
                        zIndex: 10000,
                        pointerEvents: "none",
                    }}
                >
                    {transitionText}
                </motion.div>
            )}
            {showTutorial && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.6 }}
                    style={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        width: "100%",
                        height: "100%",
                        background: "rgba(0, 0, 0, 0.75)",
                        color: "white",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        textAlign: "center",
                        fontSize: "22px",
                        padding: "20px",
                        zIndex: 10000,
                    }}
                >
                    <div style={{ maxWidth: "600px", lineHeight: "1.5em" }}>
                        <p><strong>Welcome to the escape room!</strong></p>
                        <p>Click a <strong>pin</strong> to move your character to a task.</p>
                        <p>Answer correctly to complete the task and advance.</p>
                        <p>Answer incorrectly and you’ll return to spawn before trying again.</p>
                    </div>
                    <button
                        onClick={() => setShowTutorial(false)}
                        style={{
                            marginTop: "20px",
                            background: "#00aaff",
                            color: "white",
                            border: "none",
                            borderRadius: "8px",
                            padding: "10px 20px",
                            fontSize: "18px",
                            cursor: "pointer",
                        }}
                    >
                        Got it!
                    </button>
                </motion.div>
            )}
            {/*<ParticleEffects trigger={showParticles} x={particlePosition.x} y={particlePosition.y} type="random" />*/}
        </>
    );
};
