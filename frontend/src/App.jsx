import { useEffect, useRef, useState } from "react";
import { connectWS } from "./ws";

export default function App() {
  const socket = useRef(null);
  const timer = useRef(null);

  const [userName, setUserName] = useState("");
  const [showNamePopup, setShowNamePopup] = useState(true);
  const [inputName, setInputName] = useState("");
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [typers, setTypers] = useState([]);

  // CONNECT SOCKET + LISTENERS
  useEffect(() => {
    socket.current = connectWS();

    const handleChatMessage = (msg) => {
      setMessages((prev) => [...prev, msg]);
    };

    const handleTyping = (name) => {
      setTypers((prev) => {
        if (!prev.includes(name)) {
          return [...prev, name];
        }
        return prev;
      });
    };

    const handleStopTyping = (name) => {
      setTypers((prev) => prev.filter((t) => t !== name));
    };

    socket.current.on("chatMessage", handleChatMessage);
    socket.current.on("typing", handleTyping);
    socket.current.on("stopTyping", handleStopTyping);

    return () => {
      socket.current.off("chatMessage", handleChatMessage);
      socket.current.off("typing", handleTyping);
      socket.current.off("stopTyping", handleStopTyping);
    };
  }, []);

  // TYPING INDICATOR
  useEffect(() => {
    if (!socket.current) return;

    if (text) {
      socket.current.emit("typing", userName);
      clearTimeout(timer.current);
    }

    timer.current = setTimeout(() => {
      socket.current.emit("stopTyping", userName);
    }, 1000);

    return () => clearTimeout(timer.current);
  }, [text, userName]);

  function handleNameSubmit(e) {
    e.preventDefault();
    const trimmed = inputName.trim();
    if (!trimmed) return;

    socket.current.emit("joinRoom", trimmed);

    setUserName(trimmed);
    setShowNamePopup(false);
  }

  //  NO LOCAL setMessages HERE
  function sendMessage() {
    const t = text.trim();
    if (!t) return;

    const msg = {
      sender: userName,
      text: t,
    };

    socket.current.emit("chatMessage", msg);
    setText("");
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function formatTime(ts) {
    if (!ts) return "";
    const d = new Date(ts);
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `${hh}:${mm}`;
  }

return (
  <div className="min-h-screen bg-slate-300 flex items-center justify-center p-6">

    {showNamePopup ? (
      <div className="bg-slate-500 rounded-2xl shadow-2xl p-8 w-full max-w-md">
        <h1 className="text-2xl font-bold text-white">Join Chat</h1>
        <p className="text-zinc-400 text-sm mt-1">
          Enter your name to start chatting
        </p>

        <form onSubmit={handleNameSubmit} className="mt-6 space-y-4">
          <input
            autoFocus
            value={inputName}
            onChange={(e) => setInputName(e.target.value)}
            placeholder="Your name"
            className="w-full bg-zinc-800 text-white border border-zinc-700 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-green-500"
          />
          <button
            type="submit"
            className="w-full bg-green-500 hover:bg-green-600 transition-all text-white py-3 rounded-xl font-medium"
          >
            Continue
          </button>
        </form>
      </div>
    ) : (
      <div className="w-full max-w-4xl h-[85vh] bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden">

        {/* HEADER */}
        <div className="px-6 py-4 border-b border-zinc-800 flex justify-between items-center">
          <div>
            <h2 className="text-white font-semibold text-lg">
              Realtime Group Chat
            </h2>
            {typers.length > 0 && (
              <p className="text-xs text-green-400 mt-1 animate-pulse">
                {typers.join(", ")} typing...
              </p>
            )}
          </div>

          <div className="text-sm text-zinc-400">
            Logged in as{" "}
            <span className="text-white font-medium capitalize">
              {userName}
            </span>
          </div>
        </div>

        {/* MESSAGES */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {messages.map((m) => {
            const mine = m.sender === userName;

            return (
              <div
                key={m.id}
                className={`flex ${mine ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[70%] px-4 py-3 rounded-2xl shadow-md backdrop-blur-md ${
                    mine
                      ? "bg-green-500 text-white rounded-br-sm"
                      : "bg-zinc-800 text-white rounded-bl-sm"
                  }`}
                >
                  <p className="text-sm break-words">{m.text}</p>

                  <div className="flex justify-between text-[10px] mt-2 opacity-70">
                    <span>{m.sender}</span>
                    <span>{formatTime(m.ts)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* INPUT AREA */}
        <div className="border-t border-zinc-800 p-4 bg-zinc-950">
          <div className="flex items-center gap-3 bg-zinc-800 rounded-full px-4 py-2">
            <textarea
              rows={1}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type your message..."
              className="flex-1 bg-transparent text-white resize-none outline-none text-sm"
            />
            <button
              onClick={sendMessage}
              className="bg-green-500 hover:bg-green-600 transition-all text-white px-5 py-2 rounded-full text-sm font-medium"
            >
              Send
            </button>
          </div>
        </div>

      </div>
    )}
  </div>
);
}