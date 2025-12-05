import { useEffect, useState } from "react";
import type { roomModel } from "../models/roomModel.ts";
const apiUrl = import.meta.env.VITE_API_URL;

export const useRooms = (roomId: string = "room1", round: number = 0) => {
    const [room, setRoom] = useState<roomModel | null>(null);
    const [error, setError] = useState<Error | null>(null);

    useEffect(() => {
        let cancelled = false;

        fetch(`${apiUrl}/rooms/${roomId}`)
            .then(res => {
                if (!res.ok) throw new Error(`Failed to load room ${roomId}`);
                return res.json();
            })
            .then(data => {
                if (!cancelled) setRoom(data);
            })
            .catch(err => {
                if (!cancelled) setError(err);
            });

        return () => { cancelled = true; };
    }, [roomId, round]);

    return { room, error };
};
