import React, { useState, useRef, useEffect } from "react";
import bacground_video from "./assets/bacground_video.mp4";

const API_BASE = process.env.REACT_APP_API_BASE || "https://vivian-ai-dj-backend.onrender.com";
const SESSION_ID = Math.random().toString(36).slice(2);


export default function App() {
  const [isRecording, setIsRecording] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      role: "assistant",
      content: "Hello! I'm DJ Vivian. Tap me to start talking!",
      timestamp: new Date(),
    },
  ]);
  const [inputMessage, setInputMessage] = useState("");
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [currentAudio, setCurrentAudio] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  // Value isn't read anywhere (only the setter is), but drives re-renders
  // that keep mute/unmute state consistent - kept as a setter-only ref.
  const [, setIsAudioPlaying] = useState(false);
  const [error, setError] = useState("");
  // Most recent Spotify result from /chat, shown as a "Now Playing" card
  // with Spotify's own embedded player. null when nothing's been found yet.
  const [nowPlaying, setNowPlaying] = useState(null);
  // handleAvatarClick/handleSendMessage are async and close over whatever
  // `nowPlaying` was at click time, so a same-flow setNowPlaying() call
  // (song found -> TTS finishes) wouldn't be visible to their later
  // maybeUnmuteBg() checks via the state variable alone. Mirror it into a
  // ref that's always current, and read the ref for those checks instead.
  const nowPlayingRef = useRef(null);
  useEffect(() => { nowPlayingRef.current = nowPlaying; }, [nowPlaying]);

  // --- Background video: mute/unmute only (never pause) ---
  const bgVideoRef = useRef(null);
  const muteBg = () => { const v = bgVideoRef.current; if (v) v.muted = true; };
  const unmuteBg = () => { const v = bgVideoRef.current; if (v) { v.muted = false; v.play().catch(() => {}); } };
  // Only restore ambient sound if we're not recording AND the Now Playing
  // card isn't up - otherwise the background video and Spotify's own embed
  // audio end up playing over each other. Every "TTS/recording finished"
  // call site should go through this instead of calling unmuteBg() directly.
  const maybeUnmuteBg = () => { if (!isRecording && !nowPlayingRef.current) unmuteBg(); };

  // Set lower default volume on first render
  useEffect(() => {
    if (bgVideoRef.current) {
      bgVideoRef.current.volume = 0.05;
    }
  }, []);

  useEffect(() => {
    const unlock = () => {
      unmuteBg();
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);


  function updateNowPlaying(tracks) {
    if (tracks && tracks.length > 0) {
      setNowPlaying(tracks[0]);
      // Avoid the ambient background video and the Spotify embed's audio
      // playing over each other - silence ours while the card is up.
      muteBg();
    }
  }

  function dismissNowPlaying() {
    setNowPlaying(null);
    if (!isRecording) unmuteBg();
  }

  function renderMessage(content) {
    if (!content) return "";
    return content.replace(
      /\(https:\/\/open\.spotify\.com[^)]+\)/g,
      (match) => {
        const url = match.slice(1, -1);
        return ` (<a href="${url}" target="_blank" rel="noopener noreferrer">open in Spotify</a>)`;
      }
    );
  }

  const playAudioBlob = async (blob) => {
    muteBg();
    setIsAudioPlaying(true); // ✅ Mark audio as playing

    const url = URL.createObjectURL(blob);
    if (currentAudio) {
      try { currentAudio.pause(); currentAudio.currentTime = 0; } catch {}
    }
    const audio = new Audio(url);

    audio.onended = () => {
      setCurrentAudio(null);
      setIsAudioPlaying(false); // ✅ Clear playing state
      maybeUnmuteBg();
    };

    audio.onerror = () => {
      setIsAudioPlaying(false); // ✅ Clear on error
      maybeUnmuteBg();
    };

    try {
      await audio.play();
    } catch (err) {
      console.error("Audio play error:", err);
      setIsAudioPlaying(false); // ✅ Clear if play fails
      maybeUnmuteBg();
    }
    setCurrentAudio(audio);
  };

  // --- mic -> STT -> Chat -> TTS ---
  const handleAvatarClick = async () => {
    muteBg();

    if (currentAudio) {
      try { currentAudio.pause(); currentAudio.currentTime = 0; } catch {}
      setCurrentAudio(null);
      setIsAudioPlaying(false);
    }

    if (isRecording && mediaRecorder) {
      mediaRecorder.stop();
      setIsRecording(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks = [];

      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };

      recorder.onstop = async () => {
        try {
          setIsBusy(true);
          setError("");

          // STT
          const audioBlob = new Blob(chunks, { type: "audio/wav" });
          const fd = new FormData();
          fd.append("file", audioBlob, "recording.wav");

          const sttRes = await fetch(`${API_BASE}/stt`, { method: "POST", body: fd });
          const sttJson = await sttRes.json();

          const userText = sttJson.text || "";
          const userMsg = { id: Date.now(), role: "user", content: userText, timestamp: new Date() };
          setMessages((prev) => [...prev, userMsg]);

          // Chat
          const chatRes = await fetch(`${API_BASE}/chat`, {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ prompt: userText, session_id: SESSION_ID }),
          });
          const chatJson = await chatRes.json();

          const aiText = chatJson.reply || "Sorry, I couldn't generate a reply.";
          const aiMsg = { id: Date.now() + 1, role: "assistant", content: aiText, timestamp: new Date() };
          setMessages((prev) => [...prev, aiMsg]);
          updateNowPlaying(chatJson.tracks);

          // TTS
          if (aiText) {
            const ttsRes = await fetch(`${API_BASE}/tts`, {
              method: "POST",
              headers: { "Content-Type": "application/x-www-form-urlencoded" },
              body: new URLSearchParams({ text: aiText }),
            });
            if (ttsRes.ok) {
              const audioBlob2 = await ttsRes.blob();
              await playAudioBlob(audioBlob2);
            } else {
              console.error("TTS error:", await ttsRes.text());
              maybeUnmuteBg();
            }
          } else {
            maybeUnmuteBg();
          }
        } catch (err) {
          console.error("Voice flow error:", err);
          setError(err?.message || "Something went wrong in voice flow.");
          maybeUnmuteBg();
        } finally {
          setIsBusy(false);
        }
      };

      recorder.start();
      setIsRecording(true);
      setMediaRecorder(recorder);
    } catch (err) {
      console.error("Recording error:", err);
      setError(err?.message || "Could not access microphone.");
      maybeUnmuteBg();
    }
  };

  // --- Type -> Chat -> TTS ---
  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;
    const userMsg = { id: Date.now(), role: "user", content: inputMessage, timestamp: new Date() };
    setMessages((prev) => [...prev, userMsg]);

    const prompt = inputMessage;
    setInputMessage("");

    try {
      setIsBusy(true);
      setError("");

      const res = await fetch(`${API_BASE}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ prompt, session_id: SESSION_ID }),
      });
      const data = await res.json();

      const aiText = data.reply || "Sorry, I couldn't generate a reply.";
      const aiMsg = { id: Date.now() + 1, role: "assistant", content: aiText, timestamp: new Date() };
      setMessages((prev) => [...prev, aiMsg]);
      updateNowPlaying(data.tracks);

      if (aiText) {
        const ttsRes = await fetch(`${API_BASE}/tts`, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ text: aiText }),
        });
        if (ttsRes.ok) {
          const audioBlob = await ttsRes.blob();
          await playAudioBlob(audioBlob);
        } else {
          console.error("TTS error:", await ttsRes.text());
          maybeUnmuteBg();
        }
      } else {
        maybeUnmuteBg();
      }
    } catch (err) {
      console.error("Chat error:", err);
      setError(err?.message || "Chat failed.");
      maybeUnmuteBg();
    } finally {
      setIsBusy(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") handleSendMessage();
  };

  const clearChat = () => {
    setMessages([
      { id: 1, role: "assistant", content: "Hello! I'm DJ Vivian. Tap me to start talking!", timestamp: new Date() },
    ]);
    setError("");
  };

  return (
    <div className="app">
      <video
        ref={bgVideoRef}
        autoPlay
        loop
        muted
        playsInline
        className="background-video"
      >
        <source src={bacground_video} type="video/mp4" />
        Your browser does not support the video tag.
      </video>

      <div className={`main-content ${isChatOpen ? "chat-open" : ""}`}>
        {nowPlaying && (
          <div className="now-playing">
            <button
              className="now-playing-close"
              onClick={dismissNowPlaying}
              aria-label="Dismiss now playing"
            >
              ×
            </button>
            <iframe
              title="Spotify player"
              src={`https://open.spotify.com/embed/${nowPlaying.type}/${nowPlaying.id}`}
              width="100%"
              height="152"
              frameBorder="0"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
            />
          </div>
        )}

        <button
          className={`talk-btn ${isRecording ? "recording" : ""}`}
          onClick={handleAvatarClick}
          aria-label={isRecording ? "Stop recording" : "Start recording"}
        >
          {isRecording ? "● Listening… Tap to stop" : "🎤 Talk"}
        </button>

        {error && <div style={{ marginTop: 10, color: "#ffb3b3" }}>⚠️ {error}</div>}
      </div>

      <div className="chat-toggle" onClick={() => setIsChatOpen(!isChatOpen)}>💬</div>

      <div className={`chat-sidebar ${isChatOpen ? "open" : ""}`}>
        <div className="chat-header">
          <h3>🎵 Chat with DJ Vivian</h3>
          <button className="close-btn" onClick={() => setIsChatOpen(false)}>×</button>
        </div>
        <div className="chat-messages">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`message ${m.role}`}
              dangerouslySetInnerHTML={{
                __html: (m.role === "assistant" ? "🎵 " : "") + renderMessage(m.content),
              }}
            />
          ))}
        </div>
        <div className="chat-input-container">
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type your message..."
            className="chat-input"
          />
          <button onClick={handleSendMessage} className="send-btn" disabled={isBusy}>➤</button>
        </div>
        <div className="chat-stats">
          <p>Messages: {messages.length}</p>
          <p>Status: {isBusy ? "🟡 Working" : "🟢 Online"}</p>
          <button onClick={clearChat} className="clear-btn">🗑️ Clear Chat</button>
        </div>
      </div>

      <style jsx>{`
        .background-video {
          position: fixed; top: 0; left: 0; width: 100%; height: 100%;
          object-fit: cover; z-index: -1;
        }
        * { margin: 0; padding: 0; box-sizing: border-box; }
        .app { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; min-height: 100vh; color: white; overflow-x: hidden; position: relative; }
        .main-content { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; min-height: 100vh; transition: margin-right 0.3s ease; padding: 2rem; padding-bottom: 2vh; }
        .main-content.chat-open { margin-right: 400px; }

        .talk-btn {
          background: rgba(102,126,234,0.85);
          color: #fff;
          font-size: 1.1rem;
          font-weight: 600;
          padding: 14px 36px;
          border: none;
          border-radius: 50px;
          cursor: pointer;
          transition: all 0.3s ease;
          box-shadow: 0 8px 24px rgba(102,126,234,0.4);
          backdrop-filter: blur(6px);
          z-index: 10;
        }

        .now-playing {
          position: relative;
          width: 320px;
          max-width: 90vw;
          margin-bottom: 20px;
          border-radius: 16px;
          overflow: hidden;
          box-shadow: 0 12px 32px rgba(0,0,0,0.5);
          animation: slideIn 0.3s ease;
        }
        .now-playing iframe { display: block; border-radius: 16px; }
        .now-playing-close {
          position: absolute; top: 8px; left: 8px; z-index: 2;
          width: 26px; height: 26px; border-radius: 50%;
          background: rgba(0, 0, 0, 0.75); color: #fff;
          border: 1px solid rgba(255,255,255,0.3);
          cursor: pointer; font-size: 16px; line-height: 1;
          display: flex; align-items: center; justify-content: center;
          box-shadow: 0 2px 8px rgba(0,0,0,0.5);
        }
        .talk-btn:hover,
        .talk-btn:focus {
          background: rgba(102,126,234,1);
          box-shadow: 0 10px 30px rgba(102,126,234,0.6);
          transform: translateY(-2px) scale(1.03);
          outline: none;
        }
        .talk-btn.recording {
          background: rgba(239,68,68,0.9);
          box-shadow: 0 0 20px rgba(239,68,68,0.7);
          animation: pulse-talk 1.2s infinite;
        }
        @keyframes pulse-talk {
          0% { transform: scale(1); box-shadow: 0 0 15px rgba(239,68,68,0.5);}
          50% { transform: scale(1.06); box-shadow: 0 0 25px rgba(239,68,68,0.8);}
          100% { transform: scale(1); box-shadow: 0 0 15px rgba(239,68,68,0.5);}
        }

        .chat-toggle { position: fixed; top: 50%; right: 0; transform: translateY(-50%);
          background: rgba(102, 126, 234, 0.9); color: white; border: none;
          border-radius: 30px 0 0 30px; width: 60px; height: 120px; cursor: pointer;
          font-size: 24px; transition: all 0.3s ease; box-shadow: -4px 0 20px rgba(102, 126, 234, 0.4);
          backdrop-filter: blur(10px); display: flex; align-items: center; justify-content: center; z-index: 1001;
        }
        .chat-toggle:hover { width: 80px; background: #667eea; box-shadow: -6px 0 25px rgba(102, 126, 234, 0.6);
          transform: translateY(-50%) translateX(-10px); }
        .chat-sidebar { position: fixed; top: 0; right: -400px; width: 400px; height: 100vh;
          background: rgba(26, 26, 46, 0.95); backdrop-filter: blur(20px); transition: right 0.3s ease;
          z-index: 1000; border-left: 1px solid rgba(255, 255, 255, 0.1); display: flex; flex-direction: column; }
        .chat-sidebar.open { right: 0; }
        .chat-header { padding: 20px; border-bottom: 1px solid rgba(255, 255, 255, 0.1);
          display: flex; justify-content: space-between; align-items: center;
          background: rgba(102, 126, 234, 0.1); }
        .chat-messages { flex: 1; padding: 20px; overflow-y: auto; display: flex; flex-direction: column; gap: 15px; }
        .message { padding: 12px 16px; border-radius: 18px; font-size: 0.9rem; line-height: 1.4;
          animation: slideIn 0.3s ease; max-width: 80%; }
        .message.user { background: linear-gradient(45deg, #667eea, #764ba2); color: white;
          align-self: flex-end; border-bottom-right-radius: 5px; }
        .message.assistant { background: rgba(255, 255, 255, 0.1); color: white;
          align-self: flex-start; border: 1px solid rgba(255, 255, 255, 0.1); border-bottom-left-radius: 5px; }
        @keyframes slideIn { from { opacity: 0; transform: translateY(10px);} to { opacity: 1; transform: translateY(0);} }
        .chat-input-container { padding: 20px; border-top: 1px solid rgba(255, 255, 255, 0.1);
          display: flex; gap: 10px; }
        .chat-input { flex: 1; background: rgba(255, 255, 255, 0.1); border: 1px solid rgba(255, 255, 255, 0.2);
          border-radius: 25px; padding: 12px 20px; color: white; font-size: 0.9rem; outline: none; transition: border-color 0.3s ease; }
        .chat-input::placeholder { color: rgba(255, 255, 255, 0.5); }
        .chat-input:focus { border-color: #667eea; }
        .send-btn { background: #667eea; border: none; color: white; padding: 10px 16px;
          border-radius: 10px; cursor: pointer; display: inline-flex; align-items: center;
          justify-content: center; transition: all 0.2s ease; font-size: 14px; font-weight: 600; }
        .send-btn:hover { background: #5a67d8; transform: translateY(-1px); }
        .clear-btn { background: transparent; color: #fff; border: 1px solid rgba(255,255,255,0.3);
          padding: 8px 12px; border-radius: 10px; cursor: pointer; }
        .chat-stats { padding: 15px 20px; border-top: 1px solid rgba(255, 255, 255, 0.1);
          font-size: 0.85rem; color: rgba(255, 255, 255, 0.7); }
        @media (max-width: 768px) {
          .main-content.chat-open { margin-right: 0; }
          .chat-sidebar { width: 100vw; right: -100vw; }
        }
      `}</style>
    </div>
  );
}
