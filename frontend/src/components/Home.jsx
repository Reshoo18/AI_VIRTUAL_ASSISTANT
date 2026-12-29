
import React, { useContext, useEffect, useRef, useState } from "react";
import { userDataContext } from "../context/UserContext";
import { useNavigate } from "react-router-dom";
import axios from "axios";

function Home() {
  const {
    userData,
    serverUrl,
    setUserData,
    getGeminiResponse
  } = useContext(userDataContext);

  const navigate = useNavigate();

  const [listening, setListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [assistantStarted, setAssistantStarted] = useState(false);
  const [heardText, setHeardText] = useState("");
  const [assistantMessage, setAssistantMessage] = useState(
    "Hello! I am Jarvis. How can I help you?"
  );

  const recognitionRef = useRef(null);
  const startedRef = useRef(false);
  const processingRef = useRef(false);
  const speakingRef = useRef(false);

  // Voice response
  const speak = (text) => {
    if (!text) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-IN";
    utterance.rate = 1;
    utterance.pitch = 1;

    utterance.onstart = () => {
      speakingRef.current = true;
      setIsSpeaking(true);
    };

    utterance.onend = () => {
      speakingRef.current = false;
      setIsSpeaking(false);
    };

    utterance.onerror = () => {
      speakingRef.current = false;
      setIsSpeaking(false);
    };

    window.speechSynthesis.speak(utterance);
  };

  // Website URL generator
  const getWebsiteUrl = (data) => {
    const type = (data?.type || "").toLowerCase();
    const query = encodeURIComponent(data?.userInput || "");

    if (
      type === "youtube-search" ||
      type === "youtube_search" ||
      type === "youtube-play" ||
      type === "youtube_play"
    ) {
      return `https://www.youtube.com/results?search_query=${query}`;
    }

    if (type === "google-search" || type === "google_search") {
      return `https://www.google.com/search?q=${query}`;
    }

    if (type === "instagram-open" || type === "instagram_open") {
      return "https://www.instagram.com/";
    }

    if (type === "facebook-open" || type === "facebook_open") {
      return "https://www.facebook.com/";
    }

    if (type === "spotify-search" || type === "spotify_search") {
      return `https://open.spotify.com/search/${query}`;
    }

    if (type === "spotify-open" || type === "spotify_open") {
      return "https://open.spotify.com/";
    }

    return null;
  };

  // Directly open website in a new tab
  const openWebsite = (url) => {
    if (!url) return;

    window.open(url, "_blank", "noopener,noreferrer");
  };

  // Process Gemini response
  const handleCommand = async (data) => {
    if (!data) return;

    let result = data;

    if (typeof result === "string") {
      try {
        result = JSON.parse(result);
      } catch {
        result = {
          response: result,
          type: "general"
        };
      }
    }

    const response =
      result.response ||
      "Okay, I am processing your command.";

    setAssistantMessage(response);

    // Open website automatically
    const url = getWebsiteUrl(result);

    if (url) {
      openWebsite(url);
    }

    speak(response);
  };

  // Get response from Gemini
  const processCommand = async (command) => {
    if (!command || processingRef.current) return;

    processingRef.current = true;

    try {
      setHeardText(command);
      setAssistantMessage("Thinking...");

      const result = await getGeminiResponse(command);

      await handleCommand(result);
    } catch (error) {
      console.error("Gemini Error:", error);
      setAssistantMessage("Sorry, something went wrong.");
      speak("Sorry, something went wrong.");
    } finally {
      processingRef.current = false;
    }
  };

  // Start assistant
  const startAssistant = () => {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Your browser does not support speech recognition.");
      return;
    }

    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }

    const recognition = new SpeechRecognition();

    recognition.lang = "en-IN";
    recognition.continuous = true;
    recognition.interimResults = false;

    recognition.onstart = () => {
      setListening(true);
    };

    recognition.onresult = (event) => {
      const lastResult =
        event.results[event.results.length - 1];

      if (lastResult.isFinal) {
        const transcript =
          lastResult[0].transcript.trim();

        if (transcript) {
          processCommand(transcript);
        }
      }
    };

    recognition.onerror = (event) => {
      console.error("Speech Recognition Error:", event.error);

      if (event.error === "not-allowed") {
        setAssistantMessage(
          "Please allow microphone permission."
        );
        stopAssistant();
      }
    };

    recognition.onend = () => {
      setListening(false);

      if (startedRef.current && !speakingRef.current) {
        setTimeout(() => {
          if (startedRef.current) {
            try {
              recognition.start();
            } catch (error) {
              console.log("Recognition restart:", error);
            }
          }
        }, 500);
      }
    };

    recognitionRef.current = recognition;
    startedRef.current = true;
    setAssistantStarted(true);

    try {
      recognition.start();
    } catch (error) {
      console.error(error);
    }
  };

  // Stop assistant
  const stopAssistant = () => {
    startedRef.current = false;
    setAssistantStarted(false);
    setListening(false);

    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }

    window.speechSynthesis.cancel();
    speakingRef.current = false;
    setIsSpeaking(false);
  };

  // Logout
  const handleLogout = async () => {
    try {
      await axios.get(`${serverUrl}/api/auth/logout`, {
        withCredentials: true
      });

      setUserData(null);
      navigate("/signin");
    } catch (error) {
      console.error("Logout Error:", error);
    }
  };

  useEffect(() => {
    return () => {
      startedRef.current = false;

      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }

      window.speechSynthesis.cancel();
    };
  }, []);

  return (
    <div className="min-h-screen w-full bg-[#050816] text-white flex flex-col items-center px-4 py-6">

      {/* Navbar */}
      <div className="w-full max-w-5xl flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-wider text-cyan-400">
          JARVIS AI
        </h1>

        <button
          onClick={handleLogout}
          className="px-5 py-2 rounded-full border border-red-500 text-red-400 hover:bg-red-500 hover:text-white transition"
        >
          Logout
        </button>
      </div>

      {/* Assistant */}
      <div className="flex flex-col items-center justify-center flex-1 w-full max-w-3xl">

        <div className="relative flex items-center justify-center w-72 h-72">

          {/* Animated rings */}
          <div
            className={`absolute inset-0 rounded-full border-2 border-cyan-400/40 ${
              listening || isSpeaking ? "animate-ping" : ""
            }`}
          />

          <div
            className={`absolute inset-5 rounded-full border border-blue-400/50 ${
              listening || isSpeaking ? "animate-pulse" : ""
            }`}
          />

          <div className="w-52 h-52 rounded-full bg-gradient-to-br from-cyan-500 via-blue-700 to-purple-800 flex items-center justify-center shadow-[0_0_60px_#0891b2]">

            {userData?.assistantImage ? (
              <img
                src={userData.assistantImage}
                alt="Jarvis"
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              <h1 className="text-6xl font-bold">J</h1>
            )}

          </div>
        </div>

        <h1 className="text-3xl font-bold mt-6">
          Hey, I'm {userData?.assistantName || "Jarvis"}
        </h1>

        <p className="text-cyan-400 mt-3 text-sm tracking-widest uppercase">
          {isSpeaking
            ? "Jarvis is speaking..."
            : listening
            ? "Listening to you..."
            : assistantStarted
            ? "Assistant is ready"
            : "Your personal AI assistant"}
        </p>

        {/* User command */}
        <div className="w-full mt-8 bg-white/5 border border-white/10 rounded-2xl p-5">
          <p className="text-gray-400 text-sm mb-2">
            YOU SAID
          </p>

          <p className="text-lg min-h-7">
            {heardText || "Your voice command will appear here..."}
          </p>
        </div>

        {/* Jarvis response */}
        <div className="w-full mt-4 bg-cyan-500/10 border border-cyan-400/20 rounded-2xl p-5">
          <p className="text-cyan-400 text-sm mb-2">
            JARVIS
          </p>

          <p className="text-lg min-h-7">
            {assistantMessage}
          </p>
        </div>

        {/* Start / Stop */}
        <div className="flex gap-5 mt-8">

          {!assistantStarted ? (
            <button
              onClick={startAssistant}
              className="px-10 py-3 rounded-full bg-cyan-500 text-black font-bold hover:bg-cyan-400 transition shadow-lg shadow-cyan-500/30"
            >
              Start Assistant
            </button>
          ) : (
            <button
              onClick={stopAssistant}
              className="px-10 py-3 rounded-full bg-red-500 text-white font-bold hover:bg-red-600 transition"
            >
              Stop Assistant
            </button>
          )}

        </div>

      </div>
    </div>
  );
}

export default Home;
