import React from "react";
// import { ParticleEffects } from "./ParticleEffects";

interface TaskModalProps {
    isOpen: boolean;
    question: string;
    choices: { id: number; text: string }[];
    elapsedTime: number;
    onSubmit: (choiceId: number) => void;
    onClose: () => void;
}

export const TaskModal: React.FC<TaskModalProps> = ({
                                                        isOpen,
                                                        question,
                                                        choices,
                                                        elapsedTime,
                                                        onSubmit,
                                                        onClose,
                                                    }) => {
    const [selected, setSelected] = React.useState<number | null>(null);
    const [, setShowSuccess] = React.useState(false);

    if (!isOpen) return null;

    const isMaxed = elapsedTime >= 120;

    return (
        <div
            style={{
                position: "fixed",
                inset: 0,
                background: "rgba(0,0,0,0.6)",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                zIndex: 9999,
            }}
        >
            <div
                style={{
                    background: "var(--glass-bg)",
                    backdropFilter: "var(--glass-blur)",
                    border: "1px solid var(--glass-border)",
                    borderRadius: "var(--radius)",
                    padding: "24px",
                    width: "340px",
                    color: "white",
                    boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "16px",
                    animation: "fadeIn 0.25s ease",
                }}
            >
                <h3 style={{ margin: 0, fontSize: "20px", fontWeight: 700 }}>{question}</h3>

                <div
                    style={{
                        color: isMaxed ? "var(--color-accent-pink)" : "var(--color-accent-yellow)",
                        fontWeight: 600,
                        fontSize: "14px",
                    }}
                >
                    Time on task: {elapsedTime}s
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    {choices.map((choice) => (
                        <label
                            key={choice.id}
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "10px",
                                padding: "10px 12px",
                                background: "rgba(255,255,255,0.06)",
                                borderRadius: "var(--radius)",
                                cursor: "pointer",
                                transition: "0.2s ease",
                                border: selected === choice.id ? "1px solid var(--color-primary)" : "1px solid transparent",
                            }}
                        >
                            <input
                                type="radio"
                                name="choice"
                                checked={selected === choice.id}
                                onChange={() => setSelected(choice.id)}
                            />
                            <span>{choice.text}</span>
                        </label>
                    ))}
                </div>

                <button
                    disabled={selected === null}
                    onClick={() => {
                        if (selected !== null) {
                            setShowSuccess(true);
                            setTimeout(() => {
                                onSubmit(selected);
                                setSelected(null);
                                setShowSuccess(false);
                            }, 600);
                        }
                    }}
                    className="big-btn"
                    style={{ width: "100%" }}
                >
                    Submit
                </button>

                <button
                    onClick={onClose}
                    className="small-btn"
                    style={{ width: "100%", background: "rgba(255,255,255,0.12)", border: "1px solid var(--glass-border)", marginTop: "4px" }}
                >
                    Cancel
                </button>
            </div>

            {/*<ParticleEffects trigger={showSuccess} x={100} y={100} type="random" />*/}
        </div>
    );
};