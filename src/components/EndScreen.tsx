interface EndScreenProps {
    onRestart: () => void;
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

export const EndScreen = ({ onRestart, navigateTo }: EndScreenProps) => {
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
            <div
                className="centered column gap15"
                style={{
                    width: "400px",
                    borderRadius: "20px",
                    borderColor: "white",
                    borderStyle: "solid",
                    borderWidth: "5px",
                    padding: "20px",
                    boxShadow: "0 16px 48px rgba(0,0,0,0.1)",
                    color: "white",
                    textAlign: "center",
                }}
            >
                <h1 style={{color: "white", marginBottom: "-10px"}}>🎉</h1>
                <h1 style={{color: "white", marginBottom: "10px" }}>Game Over!</h1>
                <p style={{ fontSize: "16px", marginBottom: "20px" }}>
                    You successfully escaped all 3 rooms!
                </p>

                <button className="big-btn" onClick={onRestart}>
                    Play Again
                </button>

                <button className="big-btn" onClick={() => navigateTo("leaderboard")}>
                    View Leaderboard
                </button>
            </div>
        </div>
    );
};
