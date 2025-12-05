import { useEffect, useState } from "react";

const apiUrl = import.meta.env.VITE_API_URL;

export interface Task {
    id: number;
    question: string;
    choices: { id: number; text: string }[];
    isCompleted?: boolean;
}

export const useTasks = (sessionId: number, round: number) => {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [error, setError] = useState<Error | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!sessionId) return;

        const run = async () => {
            try {
                setLoading(true);
                const res = await fetch(`${apiUrl}/sessions/${sessionId}/get-tasks`);
                if (!res.ok) throw new Error(`Failed to load tasks: ${res.statusText}`);
                const allTasks: Task[] = await res.json();
                setTasks(allTasks);
            } catch (err: unknown) {
                setError(err instanceof Error ? err : new Error("Unknown error"));
            } finally {
                setLoading(false);
            }
        };

        run();
    }, [sessionId, round]);

    return { tasks, error, loading };
};
