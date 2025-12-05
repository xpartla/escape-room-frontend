const apiUrl = import.meta.env.VITE_API_URL;

export async function writeLeaderboard(sessionId: number) {
    try {
        const res = await fetch(`${apiUrl}/sessions/${sessionId}/write-leaderboard`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
        });

        if (!res.ok) {
            throw new Error(`Failed to write leaderboard: ${res.statusText}`);
        }

        return await res.json();
    } catch (err) {
        console.error("Error writing leaderboard:", err);
        throw err;
    }
}
