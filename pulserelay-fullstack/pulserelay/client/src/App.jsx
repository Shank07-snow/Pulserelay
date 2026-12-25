import React, { useEffect, useState } from "react";
import { Navbar } from "./components/Navbar.jsx";
import { LandingPage } from "./pages/LandingPage.jsx";
import { CallRoom } from "./pages/CallRoom.jsx";
import { HistoryPage } from "./pages/HistoryPage.jsx";
import { api, getStoredToken, setStoredToken } from "./lib/api.js";
import { createSignalingSocket } from "./lib/socket.js";

const FALLBACK_INTERESTS = [
  "tech",
  "career",
  "music",
  "movies",
  "gaming",
  "fitness",
  "travel",
  "books",
  "startups",
  "languages",
];

export default function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getStoredToken());
  const [socket, setSocket] = useState(null);
  const [iceServers, setIceServers] = useState([]);
  const [availableInterests, setAvailableInterests] = useState(FALLBACK_INTERESTS);
  const [liveStats, setLiveStats] = useState({ onlineUsers: 0, activeRooms: 0, queueLength: 0 });
  const [activeView, setActiveView] = useState("call");
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    api
      .getInterests()
      .then((res) => {
        if (Array.isArray(res.interests) && res.interests.length) {
          setAvailableInterests(res.interests);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!token) {
      setBooting(false);
      return;
    }

    api
      .getMe()
      .then((res) => setUser(res.user))
      .catch(() => {
        setStoredToken(null);
        setToken(null);
        setUser(null);
      })
      .finally(() => setBooting(false));
  }, [token]);

  useEffect(() => {
    if (!user || !token) return;

    api
      .getIceServers()
      .then((res) => setIceServers(res.iceServers || []))
      .catch(() => {});

    const s = createSignalingSocket(token);
    s.on("stats:update", setLiveStats);
    setSocket(s);

    return () => {
      s.off("stats:update", setLiveStats);
      s.disconnect();
      setSocket(null);
    };
  }, [user, token]);

  const handleAuthenticated = (authedUser, newToken) => {
    setToken(newToken);
    setUser(authedUser);
    setActiveView("call");
  };

  const handleLogout = () => {
    socket?.disconnect();
    setStoredToken(null);
    setToken(null);
    setUser(null);
    setActiveView("call");
  };

  if (booting) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-obsidian text-sm text-slate-400">
        Loading PulseRelay…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-obsidian text-slate-100">
      <Navbar
        user={user}
        liveStats={liveStats}
        activeView={activeView}
        onNavigate={setActiveView}
        onLogout={handleLogout}
      />

      {!user ? (
        <LandingPage
          availableInterests={availableInterests}
          onAuthenticated={handleAuthenticated}
        />
      ) : activeView === "history" ? (
        <HistoryPage />
      ) : (
        <CallRoom
          user={user}
          socket={socket}
          iceServers={iceServers}
          availableInterests={availableInterests}
          onUserUpdate={setUser}
        />
      )}
    </div>
  );
}
