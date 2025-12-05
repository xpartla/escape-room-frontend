import { useEffect, useState } from "react";
import axios from "axios";

const apiUrl = import.meta.env.VITE_API_URL;

export function useTaskProgress(sessionId: number | null, active: boolean) {
    const [taskProgress, setTaskProgress] = useState<{ completed: number; all: number }>({
        completed: 0,
        all: 0,
    });

    useEffect(() => {
        if (!active || !sessionId) return;

        const fetchTaskProgress = async () => {
            try {
                const response = await axios.get(
                    `${apiUrl}/sessions/${sessionId}/task-amount-completed`
                );
                setTaskProgress(response.data);
            } catch (err) {
                console.error("Failed to fetch task progress:", err);
            }
        };

        fetchTaskProgress();
        const interval = setInterval(fetchTaskProgress, 5000);

        return () => clearInterval(interval);
    }, [active, sessionId]);

    return taskProgress;
}
