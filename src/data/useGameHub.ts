import { useEffect, useRef, useState } from "react";
import * as SignalR from "@microsoft/signalr";

const apiUrl = import.meta.env.VITE_API_URL;

interface Player {
    id: number;
    name: string;
    x?: number;
    y?: number;
}

interface TimerSyncTask {
    taskId: number;
    startedAt?: string;
    completedAt?: string;
    isCompleted?: boolean;
}

interface TimerSyncPayload {
    sessionId: number;
    sessionStartedAt?: string;
    tasks: TimerSyncTask[];
    totalTaskTime?: number;
}

export const useGameHub = (
    screen: string,
    selectedLobby: number | null,
    playerId: number | null
) => {
    const connectionRef = useRef<SignalR.HubConnection | null>(null);
    const playersRef = useRef<Player[]>([]);
    const [players, setPlayers] = useState<Player[]>([]);
    const [completedTasks, setCompletedTasks] = useState<number[]>([]);
    const [startedTasks, setStartedTasks] = useState<Record<number, string>>({});
    const [completedTaskTimes, setCompletedTaskTimes] = useState<Record<number, string>>({});
    const [sessionStartedAt, setSessionStartedAt] = useState<string | null>(null);
    const [totalTaskTime, setTotalTaskTime] = useState<number>(0);

    useEffect(() => {
        playersRef.current = players;
    }, [players]);

    useEffect(() => {
        if (connectionRef.current || screen !== "game" || !selectedLobby || !playerId) return;

        const conn = new SignalR.HubConnectionBuilder()
            .withUrl(`${apiUrl}/hubs/session`, { withCredentials: true })
            .withAutomaticReconnect()
            .build();

        connectionRef.current = conn;

        const startConnection = async () => {
            try {
                await conn.start();
                await conn.invoke("JoinSession", selectedLobby, playerId);

                await conn.invoke("SyncSessionTimers", selectedLobby);
            } catch (err) {
                console.error("Failed to connect or join session:", err);
            }
        };

        startConnection();

        conn.on("PlayerList", (playersFromServer: Player[]) => setPlayers(playersFromServer));

        conn.on("PlayerJoined", (player: Player) => {
            setPlayers((prev) => {
                const exists = prev.some((p) => p.id === player.id);
                return exists ? prev : [...prev, player];
            });
            if (player.id !== playerId && window.showToast)
                window.showToast(`${player.name} joined the game!`);
        });

        conn.on("PlayerMoved", (data: { playerId: number; x: number; y: number }) => {
            setPlayers((prev) =>
                prev.map((p) => (p.id === data.playerId ? { ...p, x: data.x, y: data.y } : p))
            );
        });

        conn.on("TaskStarted", (data: { taskId: number; startedAt: string }) => {
            setStartedTasks((prev) => ({ ...prev, [data.taskId]: data.startedAt }));
        });

        conn.on("TaskCompleted", (data: { taskId: number; playerId: number; completedAt?: string }) => {
            setCompletedTasks((prev) => (prev.includes(data.taskId) ? prev : [...prev, data.taskId]));
            if (data.completedAt) {
                setCompletedTaskTimes((prev) => ({
                    ...prev,
                    [data.taskId]: data.completedAt!,
                }));
            }
            if (window.showToast) {
                const playerName = playersRef.current.find((p) => p.id === data.playerId)?.name || `Player ${data.playerId}`;
                const message =
                    data.playerId === playerId
                        ? "You completed a task!"
                        : `${playerName} completed a task!`;
                window.showToast(message);
            }
        });

        conn.on("CompletedTasks", (taskIds: number[]) => setCompletedTasks(taskIds));

        conn.on("TimerSync", (data: TimerSyncPayload) => {
            const started: Record<number, string> = {};
            const completed: Record<number, string> = {};
            const completedIds: number[] = [];

            data.tasks.forEach((t) => {
                if (t.startedAt) started[t.taskId] = t.startedAt;
                if (t.completedAt) completed[t.taskId] = t.completedAt;
                if (t.isCompleted) completedIds.push(t.taskId);
            });

            if (data.sessionStartedAt) setSessionStartedAt(data.sessionStartedAt);
            if (data.totalTaskTime !== undefined) setTotalTaskTime(data.totalTaskTime);

            setStartedTasks(started);
            setCompletedTaskTimes(completed);
            setCompletedTasks(completedIds);
        });

        conn.on(
            "RoundReset",
            (data: {
                sessionId: number;
                spawnPositions: { playerId: number; x: number; y: number }[];
                numberOfTasks: number;
            }) => {
                setPlayers((prev) =>
                    prev.map((p) => {
                        const spawn = data.spawnPositions.find((sp) => sp.playerId === p.id);
                        return spawn ? { ...p, x: spawn.x, y: spawn.y } : p;
                    })
                );
                setCompletedTasks([]);
                setStartedTasks({});
                setCompletedTaskTimes({});
            }
        );

        return () => {
            conn.stop().catch((err) => console.warn("Error stopping connection:", err));
            connectionRef.current = null;
        };
    }, [screen, selectedLobby, playerId]);

    return {
        connection: connectionRef.current,
        players,
        completedTasks,
        startedTasks,
        completedTaskTimes,
        sessionStartedAt,
        totalTaskTime,
    };
};
