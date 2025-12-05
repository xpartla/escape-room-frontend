import { useState, useEffect } from "react";
import * as signalR from "@microsoft/signalr";
const apiUrl = import.meta.env.VITE_API_URL;

export interface Lobby {
    sessionId: number;
    name: string;
    isPublic: boolean;
    currentPlayers: number;
    maxPlayers: number;
    status: string;
}

export const useLobbies = () => {
    const [lobbies, setLobbies] = useState<Lobby[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    console.log(import.meta.env.VITE_API_URL)

    useEffect(() => {
        const connection = new signalR.HubConnectionBuilder()
            .withUrl(`${apiUrl}/hubs/session`, { withCredentials: true })
            .withAutomaticReconnect()
            .build();

        connection
            .start()
            .then(() => {
                console.log("Connected to SignalR hub");

                connection.on("AvailableSessionsUpdated", (updatedLobbies: Lobby[]) => {
                    setLobbies(updatedLobbies);
                    setLoading(false);
                });

                connection.invoke("BroadcastAvailableSessions");
            })
            .catch((err) => {
                console.error(err);
                setError("Unable to connect to lobby hub");
                setLoading(false);
            });

        return () => {
            connection.stop();
        };
    }, []);

    return { lobbies, loading, error };
};
