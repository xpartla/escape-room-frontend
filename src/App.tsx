import React, { useState } from 'react';
import { GameCanvas } from './GameCanvas/GameCanvas';
import {useLobbies} from "./data/useLobbies.ts";
import axios from 'axios';
import {useGameHub} from "./data/useGameHub.ts";
import {useTaskProgress} from "./data/useTaskProgress.ts";
import {seedSessionTasks} from "./data/seedTasks.ts";
import {EndScreen} from "./components/EndScreen.tsx";
import {Leaderboard} from "./components/Leaderboard.tsx";
import { motion, AnimatePresence } from "framer-motion";
import {Snowfall} from "./components/Snowfall.tsx";



const apiUrl = import.meta.env.VITE_API_URL;

declare global {
    interface Window {
        showToast?: (msg: string) => void;
    }
}

function App() {
    const [screen, setScreen] = useState<
        'intro' | 'login' | 'register' | 'modeSelection' | 'createLobby' | 'joinLobby' | 'game' | 'end' | 'leaderboard'
    >('intro');

    const [playerName, setPlayerName] = useState('');
    const [playerId, setPlayerId] = useState<number | null>(null);

    const { lobbies, loading, error } = useLobbies();
    const [lobbyType, setLobbyType] = useState<'public' | 'private'>('public');
    const [lobbyName, setLobbyName] = useState('');
    const [lobbyPassword, setLobbyPassword] = useState('');
    const [notify] = useState(false);

    const [search, setSearch] = useState('');
    const [selectedLobby, setSelectedLobby] = useState<number | null>(null);
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [joinPassword, setJoinPassword] = useState('');
    const [pin, setPin] = useState('');
    const [confirmPin, setConfirmPin] = useState('');
    const [, setHistory] = useState<typeof screen[]>([]);
    const [showMenu, setShowMenu] = useState(false);
    const [totalElapsed, setTotalElapsed] = useState(0);
    const [leaderId, setLeaderId] = useState<number | null>(null);
    const [sessionElapsed, setSessionElapsed] = useState(0);
    const [toasts, setToasts] = useState<{ id: number; message: string }[]>([]);
    const [currentLevel, setCurrentLevel] = useState(1);

    const showToast = (message: string) => {
        const id = Date.now();
        setToasts((prev) => [...prev, { id, message }]);
        setTimeout(() => {
            setToasts((prev) => prev.filter((t) => t.id !== id));
        }, 3000);
    };
    window.showToast = showToast;


    const { connection, players, completedTasks, startedTasks, completedTaskTimes, sessionStartedAt, totalTaskTime } =
        useGameHub(screen, selectedLobby, playerId);

    const taskProgress = useTaskProgress(selectedLobby, screen === "game");

    const navigateTo = (next: typeof screen) => {
        setHistory((prev) => [...prev, screen]);
        setScreen(next);
    };

    const goBack = () => {
        setHistory((prev) => {
            if (prev.length === 0) return prev;
            const last = prev[prev.length - 1];
            setScreen(last);
            return prev.slice(0, -1);
        });
    };

    const handleCreateLobby = async () => {
        if (!playerId) {
            alert("Player not created yet!");
            return;
        }
        try {
            const response = await axios.post(`${apiUrl}/sessions/create-public`, {
                name: lobbyName,
                type: lobbyType,
                password: lobbyType === 'private' ? lobbyPassword : undefined,
                MapPath: "test",
                notify,
                LeaderId: playerId
            });

            const sessionId = response.data;

            await seedSessionTasks(sessionId, 5);

            console.log('Lobby created:', sessionId);
            setSelectedLobby(sessionId);
            setLeaderId(playerId);
            navigateTo('game');
        } catch (error) {
            console.error('Failed to create lobby:', error);
            alert('Error creating lobby. Please try again.');
        }
    };

    const handleJoinLobby = async () => {
        const lobby = lobbies.find((l) => l.sessionId === selectedLobby);
        if (!lobby) return;

        if (lobby.currentPlayers >= lobby.maxPlayers) {
            window.showToast?.("Lobby is full.");
            return;
        }

        try {
            if (!lobby.isPublic) {
                setShowPasswordModal(true);
            } else {
                await axios.post(`${apiUrl}/sessions/${selectedLobby}/join`, {
                    sessionId: selectedLobby,
                    playerId: playerId
                });
                navigateTo('game');
            }
        } catch (error) {
            console.error('Failed to join lobby:', error);
            alert('Error joining lobby. It may be full now.');
        }
    };

    const handleLogin = async () => {
        if (!playerName.trim() || !pin.trim()) {
            alert('Name and PIN required');
            return;
        }
        try {
            const response = await axios.post(`${apiUrl}/players/login`, {
                name: playerName,
                pin: pin
            });
            setPlayerId(response.data);
            navigateTo('modeSelection');
        } catch (error) {
            console.error('Failed to login player:', error);
            alert('Invalid name or PIN');
        }
    };

    const handleRegister = async () => {
        if (!playerName.trim()) {
            alert('Name required');
            return;
        }
        if (!/^\d{4}$/.test(pin)) {
            alert('PIN must be exactly 4 digits');
            return;
        }
        if (pin !== confirmPin) {
            alert('PINs do not match');
            return;
        }

        try {
            const response = await axios.post(`${apiUrl}/players/register`, {
                name: playerName,
                pin: pin,
            });
            setPlayerId(response.data);
            navigateTo('modeSelection');
        } catch (error) {
            console.error('Failed to register player:', error);
            alert('Username already in use');
        }
    };

    const filteredLobbies = lobbies.filter((l) =>
        l.name.toLowerCase().includes(search.toLowerCase())
    );

    if (loading) return <div>Loading lobbies...</div>;
    if (error) return <div>{error}</div>;

    const isPreGame =
        screen === 'intro' ||
        screen === 'login' ||
        screen === 'register' ||
        screen === 'modeSelection' ||
        screen === 'createLobby' ||
        screen === 'joinLobby';

    const menuButtonStyle: React.CSSProperties = {
        background: "transparent",
        color: "#fff",
        border: "none",
        textAlign: "left",
        cursor: "pointer",
        padding: "6px 8px",
        borderRadius: "6px",
        transition: "background 0.2s ease",
        fontSize: "0.9rem",
    };

    return (
        <div className={`app-container ${isPreGame ? 'pre-game' : 'game'}`}>
            {isPreGame && (
                <>
                    <Snowfall side="left" />
                    <Snowfall side="right" />
                </>
            )}

            {/*{screen !== 'intro' && screen !== 'game' && (*/}
            {/*    <button*/}
            {/*        className="small-btn"*/}
            {/*        style={{ position: 'absolute', top: 10, left: 10 }}*/}
            {/*        onClick={goBack}*/}
            {/*    >*/}
            {/*        ⬅ Back*/}
            {/*    </button>*/}
            {/*)}*/}

            {/* Intro Screen */}
            {screen === 'intro' && (
                <div className="intro-wrapper">

                    <img
                        src="/assets/images/Decor_BricksUp.png"
                        alt="Top Border"
                        className="intro-border top"
                    />

                    <div className="intro-content">
                        <img
                            src="/assets/images/Title_EscapeTheITOffice.png"
                            alt="Escape the IT Office title"
                            className="intro-title-img"
                        />

                        <img
                            src="/assets/images/Logo_EscapeRoom.png"
                            alt="Game Logo"
                            className="intro-logo"
                        />

                        <p className="intro-text">
                            Welcome to <strong>Escape the IT Office</strong> — an escape room adventure!
                            Team up with up to 5 players to solve puzzles and clear <strong>3 rooms</strong>.
                            Each task has its own timer — it starts when someone opens it and stops on the correct answer.
                            Finish them as fast as possible!
                        </p>

                        <div className="intro-buttons">
                            <button className="big-btn" onClick={() => navigateTo('register')}>
                                New Player
                            </button>
                            <button className="big-btn-outline" onClick={() => navigateTo('login')}>
                                Existing Player
                            </button>
                        </div>
                    </div>

                    <img
                        src="/assets/images/Decor_BricksDown.png"
                        alt="Bottom Border"
                        className="intro-border bottom"
                    />

                </div>
            )}



            {/* Login Screen */}
            {screen === 'login' && (
                <div className="screen-wrapper">
                    <img
                        src="/assets/images/Decor_BricksUp.png"
                        alt="Top Border"
                        className="intro-border top"
                    />
                    <form
                        className="centered column gap15"
                        style={{ width: '300px' }}
                        onSubmit={async (e) => {
                            e.preventDefault();
                            await handleLogin();
                        }}
                    >
                        <input
                            type="text"
                            placeholder="Enter your name"
                            value={playerName}
                            onChange={(e) => setPlayerName(e.target.value)}
                            className="input"
                        />
                        <input
                            type="password"
                            placeholder="Enter a 4-digit PIN"
                            value={pin}
                            onChange={(e) => {
                                const value = e.target.value;
                                if (/^\d{0,4}$/.test(value)) setPin(value);
                            }}
                            className="input"
                        />
                        <button
                            type="submit"
                            className="big-btn"
                            disabled={!playerName.trim() || !pin.trim()}
                        >
                            Continue
                        </button>
                        <button
                            type="button"
                            className="small-btn"
                            onClick={goBack}
                        >
                            ⬅ Back
                        </button>
                    </form>
                    <img
                        src="/assets/images/Decor_BricksDown.png"
                        alt="Bottom Border"
                        className="intro-border bottom"
                    />
                </div>

            )}


            {screen === 'register' && (
                <div className={`screen-wrapper`}>
                    <img
                        src="/assets/images/Decor_BricksUp.png"
                        alt="Top Border"
                        className="intro-border top"
                    />
                    <form
                        className="centered column gap15"
                        style={{ width: '300px' }}
                        onSubmit={async (e) => {
                            e.preventDefault();
                            await handleRegister();
                        }}
                    >
                        {/* Name Field */}
                        <input
                            type="text"
                            placeholder="Enter your name"
                            value={playerName}
                            onChange={(e) => setPlayerName(e.target.value)}
                            className="input"
                        />

                        {/* PIN Field */}
                        <input
                            type="password"
                            placeholder="Enter a 4-digit PIN"
                            value={pin}
                            onChange={(e) => {
                                const value = e.target.value;
                                if (/^\d{0,4}$/.test(value)) setPin(value);
                            }}
                            className="input"
                        />

                        {/* Confirm PIN Field */}
                        <input
                            type="password"
                            placeholder="Confirm PIN"
                            value={confirmPin}
                            onChange={(e) => {
                                const value = e.target.value;
                                if (/^\d{0,4}$/.test(value)) setConfirmPin(value);
                            }}
                            className="input"
                        />

                        <p style={{textAlign:"center"}}>Make sure you <b>remember your PIN!</b> There is no way to recover your account once it's forgotten - you'll have to create a new one.</p>

                        {/* Register Button */}
                        <button
                            type="submit"
                            className="big-btn"
                            disabled={!playerName.trim() || !pin || !confirmPin}
                        >
                            Register
                        </button>

                        <button
                            type="button"
                            className="small-btn"
                            onClick={goBack}
                        >
                            ⬅ Back
                        </button>
                    </form>
                    <img
                        src="/assets/images/Decor_BricksDown.png"
                        alt="Bottom Border"
                        className="intro-border bottom"
                    />
                </div>
            )}



            {/* Mode Selection */}
            {screen === 'modeSelection' && (
                <div className="screen-wrapper">
                    <img
                        src="/assets/images/Decor_BricksUp.png"
                        alt="Top Border"
                        className="intro-border top"
                    />
                    <div className={'mode-selection'}>
                        <button className="medium-btn" onClick={() => navigateTo('createLobby')}>
                            Create
                        </button>
                        <button className="medium-btn" onClick={() => navigateTo('joinLobby')}>
                            Join
                        </button>
                        <button className="medium-btn" onClick={() => navigateTo('leaderboard')}>
                            Leaderboard
                        </button>
                        <button
                            className="small-btn"
                            onClick={goBack}
                        >
                            ⬅ Back
                        </button>
                    </div>
                    <img
                        src="/assets/images/Decor_BricksDown.png"
                        alt="Bottom Border"
                        className="intro-border bottom"
                    />
                </div>
            )}


            {/* Create Lobby */}
            {screen === 'createLobby' && (
                <div className="screen-wrapper">
                    <img
                        src="/assets/images/Decor_BricksUp.png"
                        alt="Top Border"
                        className="intro-border top"
                    />
                    <form
                        className="centered column gap15"
                        style={{ width: '300px' }}
                        onSubmit={async (e) => {
                            e.preventDefault();
                            await handleCreateLobby();
                        }}
                    >
                        <div>
                            <label>
                                <input
                                    type="radio"
                                    name="type"
                                    value="public"
                                    checked={lobbyType === 'public'}
                                    onChange={() => setLobbyType('public')}
                                />
                                Public
                            </label>
                            <label style={{ marginLeft: '20px' }}>
                                <input
                                    type="radio"
                                    name="type"
                                    value="private"
                                    checked={lobbyType === 'private'}
                                    onChange={() => setLobbyType('private')}
                                />
                                Private
                            </label>
                        </div>
                        <input
                            type="text"
                            placeholder="Lobby name"
                            value={lobbyName}
                            onChange={(e) => setLobbyName(e.target.value)}
                            className="input"
                        />
                        {lobbyType === 'private' && (
                            <input
                                type="password"
                                placeholder="Password"
                                value={lobbyPassword}
                                onChange={(e) => setLobbyPassword(e.target.value)}
                                className="input"
                            />
                        )}
                        <button type="submit" className="medium-btn">
                            Create Lobby
                        </button>
                        <button
                            type="button"
                            className="small-btn"
                            onClick={goBack}
                        >
                            ⬅ Back
                        </button>
                    </form>
                    <img
                        src="/assets/images/Decor_BricksDown.png"
                        alt="Bottom Border"
                        className="intro-border bottom"
                    />
                </div>

            )}

            {/* Join Lobby */}
            {screen === 'joinLobby' && (
                <div className="screen-wrapper">
                    <img
                        src="/assets/images/Decor_BricksUp.png"
                        alt="Top Border"
                        className="intro-border top"
                    />
                    <div className="join-lobby-wrapper">
                        <div className="join-lobby-card">
                            <h2 className="join-title">Join a Lobby</h2>

                            <input
                                type="text"
                                placeholder="Search lobbies..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="input join-search"
                            />

                            <div className="lobby-list clean-list">
                                {filteredLobbies.map((lobby) => (
                                    <div
                                        key={lobby.sessionId}
                                        onClick={() => {
                                            if (lobby.currentPlayers < lobby.maxPlayers)
                                                setSelectedLobby(lobby.sessionId);
                                        }}
                                            className={`lobby-item modern 
                                                ${selectedLobby === lobby.sessionId ? 'selected' : ''} 
                                                ${lobby.currentPlayers >= lobby.maxPlayers ? 'disabled' : ''}`}
                                    >
                                    <div className="lobby-left">
                                            <b>{lobby.name}</b> {!lobby.isPublic && <span className="lock">🔒</span>}
                                        </div>
                                        <div className="lobby-right">
                                            {lobby.currentPlayers}/{lobby.maxPlayers}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <button
                                type="button"
                                className="medium-btn"
                                disabled={
                                    selectedLobby === null ||
                                    (lobbies.find(l => l.sessionId === selectedLobby)?.currentPlayers ?? 0) >=
                                    (lobbies.find(l => l.sessionId === selectedLobby)?.maxPlayers ?? 999)
                                }
                                onClick={handleJoinLobby}
                            >
                                Join
                            </button>


                            <button type="button" className="small-btn" onClick={goBack}>
                                ⬅ Back
                            </button>
                        </div>
                    </div>
                    <img
                        src="/assets/images/Decor_BricksDown.png"
                        alt="Bottom Border"
                        className="intro-border bottom"
                    />
                </div>

            )}

            {/* Password Modal */}
            {showPasswordModal && (
                <div className="screen-wrapper">
                    <img
                        src="/assets/images/Decor_BricksUp.png"
                        alt="Top Border"
                        className="intro-border top"
                    />
                    <div className="modal-overlay">
                        <form
                            className="modal"
                            onSubmit={async (e) => {
                                e.preventDefault();
                                try{
                                    await axios.post(`${apiUrl}/sessions/${selectedLobby}/join`, {
                                        sessionId: selectedLobby,
                                        playerId: playerId,
                                        password: joinPassword
                                    });
                                    setShowPasswordModal(false);
                                    navigateTo('game');
                                } catch (error) {
                                    console.error('Failed to join lobby:', error);
                                    alert('Error joining lobby');
                                }
                            }}
                        >
                            <h3>Enter Password</h3>
                            <input
                                type="password"
                                className="input"
                                value={joinPassword}
                                onChange={(e) => setJoinPassword(e.target.value)}
                            />
                            <button
                                type="submit"
                                className="medium-btn"
                            >
                                Join
                            </button>
                            <button
                                type="button"
                                style={{
                                    background: 'transparent',
                                    border: 'none',
                                    color: '#2870ed',
                                    cursor: 'pointer',
                                }}
                                onClick={() => setShowPasswordModal(false)}
                            >
                                Cancel
                            </button>
                        </form>
                    </div>
                    <img
                        src="/assets/images/Decor_BricksDown.png"
                        alt="Bottom Border"
                        className="intro-border bottom"
                    />
                </div>

            )}

            {/* Game */}
            {screen === 'game' && (
                <>
                    <AnimatePresence>
                        {screen === "game" && (
                            <motion.div
                                key="hud"
                                className="top-bar"
                                initial={{ opacity: 0, y: -20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                                transition={{ duration: 0.5, ease: "easeOut" }}
                                style={{
                                    position: "fixed",
                                    top: 0,
                                    left: 0,
                                    right: 0,
                                    height: "60px",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    padding: "0.6rem 1.2rem",
                                    background: "rgba(40, 112, 237, 0.6)",
                                    backdropFilter: "blur(6px)",
                                    borderBottom: "1px solid rgba(255, 255, 255, 0.2)",
                                    color: "white",
                                    fontFamily: "JetBrains Mono, monospace",
                                    letterSpacing: "0.5px",
                                    boxShadow: "0 2px 10px rgba(0,0,0,0.4)",
                                    zIndex: 9999,
                                }}
                            >
                                {/* --- Left menu --- */}
                                <div style={{ position: "relative" }}>
                                    <button
                                        className="small-btn"
                                        onClick={() => setShowMenu((prev) => !prev)}
                                        style={{
                                            background: "rgba(255,255,255,0.1)",
                                            color: "#fff",
                                            border: "1px solid rgba(255,255,255,0.2)",
                                            borderRadius: "8px",
                                            padding: "6px 10px",
                                            cursor: "pointer",
                                            transition: "all 0.2s ease",
                                        }}
                                        onMouseEnter={(e) =>
                                            (e.currentTarget.style.background = "rgba(255,255,255,0.25)")
                                        }
                                        onMouseLeave={(e) =>
                                            (e.currentTarget.style.background = "rgba(255,255,255,0.1)")
                                        }
                                    >
                                        ☰
                                    </button>

                                    {showMenu && (
                                        <motion.div
                                            initial={{ opacity: 0, y: -10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -10 }}
                                            transition={{ duration: 0.25 }}
                                            style={{
                                                position: "absolute",
                                                top: "40px",
                                                left: "0",
                                                background: "rgba(30,30,30,0.95)",
                                                color: "#fff",
                                                borderRadius: "10px",
                                                padding: "10px",
                                                display: "flex",
                                                flexDirection: "column",
                                                gap: "8px",
                                                boxShadow: "0 4px 12px rgba(0,0,0,0.5)",
                                                minWidth: "160px",
                                                zIndex: 2000,
                                            }}
                                        >
                                            <button style={menuButtonStyle} onClick={() => { setShowMenu(false); navigateTo("intro"); }}>Log out</button>
                                            <button style={menuButtonStyle} onClick={() => { setShowMenu(false); navigateTo("modeSelection"); }}>Leave room</button>
                                            <button style={menuButtonStyle} onClick={() => { setShowMenu(false); navigateTo("joinLobby"); }}>Join different lobby</button>
                                        </motion.div>
                                    )}
                                </div>

                                {/* --- Center stats --- */}
                                <div
                                    style={{
                                        position: "absolute",
                                        left: "50%",
                                        top: "50%",
                                        transform: "translate(-50%, -50%)",
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "2rem",
                                        fontSize: "1rem",
                                        fontWeight: 500,
                                        textShadow: "0 0 4px rgba(0,0,0,0.8)",
                                    }}
                                >
                                    <div style={{ textAlign: "center" }}>
                                        <span style={{ opacity: 0.7, display: "block" }}>Team Time</span>
                                        <span style={{ color: "#00ffaa", fontWeight: "bold", fontSize: "1.3rem" }}>
            {Math.floor(totalElapsed)}s
          </span>
                                    </div>
                                    <div style={{ width: "1px", height: "2rem", background: "rgba(255,255,255,0.3)" }} />
                                    <div style={{ textAlign: "center" }}>
                                        <span style={{ opacity: 0.7, display: "block" }}>Session</span>
                                        <span style={{ color: "#33aaff", fontWeight: "bold", fontSize: "1.3rem" }}>
            {Math.floor(sessionElapsed)}s
          </span>
                                    </div>
                                    <div style={{ width: "1px", height: "2rem", background: "rgba(255,255,255,0.3)" }} />
                                    <div style={{ textAlign: "center" }}>
                                        <span style={{ opacity: 0.7, display: "block" }}>Tasks</span>
                                        <span style={{ color: "#ffd966", fontWeight: "bold", fontSize: "1.3rem" }}>
            {taskProgress.completed}/{taskProgress.all}
          </span>
                                    </div>
                                    <div style={{ width: "1px", height: "2rem", background: "rgba(255,255,255,0.3)" }} />
                                    <div style={{ textAlign: "center" }}>
                                        <span style={{ opacity: 0.7, display: "block" }}>Level</span>
                                        <span style={{ color: "#ff66ff", fontWeight: "bold", fontSize: "1.3rem" }}>
            {currentLevel}/3
          </span>
                                    </div>
                                </div>

                                <div style={{ width: "40px" }} />
                            </motion.div>
                        )}
                    </AnimatePresence>



                    <div className="game-container">
                        <GameCanvas
                            players={players}
                            connection={connection}
                            playerId={playerId!}
                            sessionId={selectedLobby!}
                            completedTasks={completedTasks}
                            startedTasks={startedTasks}
                            completedTaskTimes={completedTaskTimes}
                            totalTaskTime={totalTaskTime}
                            onTotalElapsedChange={setTotalElapsed}
                            onGameOver={() => setScreen("end")}
                            leaderId={leaderId!}
                            onSessionElapsedChange={setSessionElapsed}
                            sessionStartedAt={sessionStartedAt}
                            showToast={showToast}
                            onLevelChange={setCurrentLevel}
                        />

                    </div>
                </>
            )}

            {screen === "end" && (
                <EndScreen
                    onRestart={() => setScreen("modeSelection")}
                    navigateTo={setScreen}
                />
            )}

            {screen === "leaderboard" && (
                <Leaderboard navigateTo={setScreen} />
            )}

            <AnimatePresence>
                {toasts.map((toast) => (
                    <motion.div
                        key={toast.id}
                        initial={{ opacity: 0, y: 20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 20, scale: 0.95 }}
                        transition={{ duration: 0.3 }}
                        style={{
                            position: "fixed",
                            bottom: "20px",
                            right: "20px",
                            background: "rgba(30, 30, 30, 0.9)",
                            color: "#fff",
                            borderRadius: "10px",
                            padding: "12px 18px",
                            boxShadow: "0 4px 14px rgba(0,0,0,0.4)",
                            fontSize: "1rem",
                            fontWeight: 500,
                            letterSpacing: "0.3px",
                            border: "1px solid rgba(255,255,255,0.1)",
                            zIndex: 9999,
                            backdropFilter: "blur(8px)",
                            marginTop: "10px",
                        }}
                    >
                        {toast.message}
                    </motion.div>
                ))}
            </AnimatePresence>
        </div>
    );
}

export default App;
