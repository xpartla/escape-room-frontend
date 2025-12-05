const apiUrl = import.meta.env.VITE_API_URL;

export async function seedSessionTasks(sessionId: number, numberOfTasks = 5): Promise<void> {
    try{
        const response = await fetch(`${apiUrl}/sessions/${sessionId}/seed-tasks`, {
            method: "POST",
            headers: {
                "content-type": "application/json",
            },
            body: JSON.stringify({
                numberOfTasks,
            }),
        });

        if (!response.ok) {
            throw new Error(response.statusText);
        }
    }
    catch (error) {
        console.error(error);
        throw error;
    }
}