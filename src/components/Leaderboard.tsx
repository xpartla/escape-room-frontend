import { useEffect, useState } from "react";
import axios from "axios";

const apiUrl = import.meta.env.VITE_API_URL;

interface LeaderboardEntry {
    teamName: string;
    totalTime: string;
    sessionTime: string;
    players: string[];
}

interface LeaderboardProps {
    navigateTo: (
        screen:
            | "intro"
            | "login"
            | "register"
            | "modeSelection"
            | "createLobby"
            | "joinLobby"
            | "game"
            | "end"
            | "leaderboard"
    ) => void;
}

export const Leaderboard = ({ navigateTo }: LeaderboardProps) => {
    const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
    const [page, setPage] = useState(1);
    const pageSize = 10;

    useEffect(() => {
        axios
            .get(`${apiUrl}/sessions/get-leaderboard`)
            .then((res) => setEntries(res.data))
            .catch((err) => console.error("Failed to fetch leaderboard:", err));
    }, []);

    const paginated = entries.slice((page - 1) * pageSize, page * pageSize);

    const formatTime = (time: string) => {
        const [h, m, s] = time.split(":");
        const [sec, ms = "0"] = s.split(".");
        return `${parseInt(h)}h ${parseInt(m)}m ${parseInt(sec)}s ${ms.padEnd(3, "0").slice(0, 2)}ms`;
    };


    return (
        <div
            style={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                height: "100%",
                width: "100%",
            }}
        >
            <div className="centered column gap15" style={{ width: "600px" }}>
                <h1 style={{ color: "#2870ed" }}>🏆 Leaderboard</h1>

                <div
                    style={{
                        backgroundColor: "white",
                        borderRadius: "8px",
                        padding: "20px",
                        width: "100%",
                        boxShadow: "0 2px 6px rgba(0,0,0,0.1)",
                        color: "#000",
                    }}
                >
                    <table
                        style={{
                            borderCollapse: "collapse",
                            width: "100%",
                            color: "#000",
                        }}
                    >
                        <thead>
                        <tr style={{ textAlign: "left", borderBottom: "1px solid #ddd" }}>
                            <th style={{ padding: "8px" }}>Team</th>
                            <th style={{ padding: "8px" }}>Task time</th>
                            <th style={{ padding: "8px" }}>Total time</th>
                            <th style={{ padding: "8px" }}>Players</th>
                        </tr>
                        </thead>
                        <tbody>
                        {paginated.map((entry, idx) => (
                            <tr key={idx} style={{ borderBottom: "1px solid #eee" }}>
                                <td style={{ padding: "8px" }}>{entry.teamName}</td>
                                <td style={{ padding: "8px", color: "#2870ed" }}>
                                    {formatTime(entry.totalTime)}
                                </td>
                                <td style={{ padding: "8px", color: "#2870ed" }}>
                                    {formatTime(entry.sessionTime)}
                                </td>
                                <td style={{ padding: "8px" }}>
                                    <details>
                                        <summary
                                            style={{
                                                cursor: "pointer",
                                                color: "#2870ed",
                                            }}
                                        >
                                            Show
                                        </summary>
                                        <ul
                                            style={{
                                                marginLeft: "20px",
                                                color: "#000",
                                                listStyleType: "none",
                                            }}
                                        >
                                            {entry.players.map((p, i) => (
                                                <li key={i}>{p}</li>
                                            ))}
                                        </ul>
                                    </details>
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                <div className="centered row gap15" style={{ marginTop: "15px" }}>
                    <button
                        className="medium-btn"
                        onClick={() => setPage((p) => Math.max(p - 1, 1))}
                        disabled={page === 1}
                    >
                        Prev
                    </button>
                    <span>
                        Page {page} of {Math.ceil(entries.length / pageSize)}
                    </span>
                    <button
                        className="medium-btn"
                        onClick={() =>
                            setPage((p) =>
                                p * pageSize < entries.length ? p + 1 : p
                            )
                        }
                        disabled={page * pageSize >= entries.length}
                    >
                        Next
                    </button>
                </div>

                {/* Back Button */}
                <button
                    className="small-btn"
                    onClick={() => navigateTo("modeSelection")}
                >
                    ⬅ Back
                </button>
            </div>
        </div>
    );
};
