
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

  const [assistantStarted, setAssistantStarted] = useState(false);
  const [listening, setListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [heardText, setHeardText] = useState("");
  const [assistantMessage, setAssistantMessage] = useState(
    "Hello! I am Jarvis. Tell me what to do."
  );

  const recognitionRef = useRef(null);
  const startedRef = useRef(false);
  const processingRef = useRef(false);
  const speakingRef = useRef(false);

  // Speak response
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

      if (startedRef.current && recognitionRef.current) {
        try {
          recognitionRef.current.start();
        } catch (error) {
          console.log(error);
        }
      }
    };

    utterance.onerror = () => {
      speakingRef.current = false;
      setIsSpeaking(false);
    };

    window.speechSynthesis.speak(utterance);
  };

  // Detect website commands directly from spoken text
  const detectWebsiteCommand = (command) => {
    const text = command.toLowerCase().trim();

    // YouTube
    if (/\b(open|launch|go to)\b.*\byoutube\b/.test(text)) {
      return {
        url: "https://www.youtube.com/",
        message: "Opening YouTube in a new tab."
      };
    }

    // Google
    if (/\b(open|launch|go to)\b.*\bgoogle\b/.test(text)) {
      return {
        url: "https://www.google.com/",
        message: "Opening Google in a new tab."
      };
    }

    // Instagram
    if (/\b(open|launch|go to)\b.*\binstagram\b/.test(text)) {
      return {
        url: "https://www.instagram.com/",
        message: "Opening Instagram in a new tab."
      };
    }

    // Facebook
    if (/\b(open|launch|go to)\b.*\bfacebook\b/.test(text)) {
      return {
        url: "https://www.facebook.com/",
        message: "Opening Facebook in a new tab."
      };
    }

    // Spotify
    if (/\b(open|launch|go to)\b.*\bspotify\b/.test(text)) {
      return {
        url: "https://open.spotify.com/",
        message: "Opening Spotify in a new tab."
      };
    }

    // YouTube search
    const youtubeSearch = text.match(
      /(?:search|play|find)\s+(.+?)\s+(?:on|in)\s+youtube/
    );

    if (youtubeSearch) {
      return {
        url: `https://www.youtube.com/results?search_query=${encodeURIComponent(
          youtubeSearch[1]
        )}`,
        message: `Searching ${youtubeSearch[1]} on YouTube.`
      };
    }

    // Google search
    const googleSearch = text.match(
      /search\s+(.+?)\s+(?:on|in)\s+google/
    );

    if (googleSearch) {
      return {
        url: `https://www.google.com/search?q=${encodeURIComponent(
          googleSearch[1]
        )}`,
        message: `Searching ${googleSearch[1]} on Google.`
      };
    }

    return null;
  };

  // Process voice command
  const processCommand = async (command) => {
    if (!command || processingRef.current) return;

    processingRef.current = true;
    setHeardText(command);

    try {
      // First check direct website commands
      const websiteCommand = detectWebsiteCommand(command);

      if (websiteCommand) {
        setAssistantMessage(websiteCommand.message);

        // Directly open new tab
        const newTab = window.open(
          websiteCommand.url,
          "_blank"
        );

        if (!newTab) {
          setAssistantMessage(
            "Browser blocked the new tab. Please allow pop-ups for this website."
          );
        }

        speak(websiteCommand.message);
        return;
      }

      // Other commands go to Gemini
      setAssistantMessage("Thinking...");

      const result = await getGeminiResponse(command);

      let data = result;

      if (typeof data === "string") {
        try {
          data = JSON.parse(data);
        } catch {
          data = { response: data };
        }
      }

      const response =
        data?.response || "I am ready for your next command.";

      setAssistantMessage(response);

      speak(response);

    } catch (error) {
      console.error("Command Error:", error);
      setAssistantMessage("Sorry, something went wrong.");
      speak("Sorry, something went wrong.");
    } finally {
      processingRef.current = false;
    }
  };

  // Start listening
  const startAssistant = () => {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Please use Google Chrome for voice recognition.");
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
      const result = event.results[event.results.length - 1];

      if (result.isFinal) {
        const command = result[0].transcript.trim();

        if (command) {
          processCommand(command);
        }
      }
    };

    recognition.onerror = (event) => {
      console.log("Recognition Error:", event.error);

      if (event.error === "not-allowed") {
        setAssistantMessage("Please allow microphone permission.");
        startedRef.current = false;
        setAssistantStarted(false);
      }
    };

    recognition.onend = () => {
      setListening(false);

      if (
        startedRef.current &&
        !speakingRef.current &&
        !processingRef.current
      ) {
        setTimeout(() => {
          try {
            recognition.start();
          } catch (error) {
            console.log("Restart error:", error);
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
      console.log(error);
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
      console.log("Logout Error:", error);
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
    <div className="min-h-screen bg-[#050816] text-white flex flex-col items-center px-5 py-6">

      {/* Navbar */}
      <div className="w-full max-w-5xl flex justify-between items-center">
        <h1 className="text-2xl font-bold text-cyan-400">
          JARVIS AI
        </h1>

        <button
          onClick={handleLogout}
          className="bg-red-500 px-5 py-2 rounded-full font-semibold"
        >
          Logout
        </button>
      </div>

      {/* Main */}
      <div className="flex-1 flex flex-col items-center justify-center w-full max-w-2xl">

        {/* Animation */}
        <div className="relative w-64 h-64 flex items-center justify-center">

          <div
            className={`absolute inset-0 rounded-full border-2 border-cyan-400 ${
              listening || isSpeaking ? "animate-ping" : ""
            }`}
          />

          <div className="absolute inset-5 rounded-full border border-blue-400 animate-pulse" />

          <div className="w-44 h-44 rounded-full bg-gradient-to-br from-cyan-400 to-blue-800 flex items-center justify-center shadow-[0_0_70px_#0891b2] overflow-hidden">

            {userData?.assistantImage ? (
              <img
                src={userData.assistantImage}
                alt="Jarvis"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-6xl font-bold">J</span>
            )}

          </div>
        </div>

        <h1 className="text-3xl font-bold mt-6">
          Hey, I'm {userData?.assistantName || "Jarvis"}
        </h1>

        <p className="text-cyan-400 mt-3">
          {isSpeaking
            ? "Jarvis is speaking..."
            : listening
            ? "Listening..."
            : "Your AI Voice Assistant"}
        </p>

        {/* User command */}
        <div className="w-full mt-8 p-5 rounded-2xl bg-white/5 border border-white/10">
          <p className="text-cyan-400 text-sm mb-2">YOU SAID</p>
          <p className="text-lg">
            {heardText || "Say something to Jarvis..."}
          </p>
        </div>

        {/* Response */}
        <div className="w-full mt-4 p-5 rounded-2xl bg-cyan-500/10 border border-cyan-400/20">
          <p className="text-cyan-400 text-sm mb-2">JARVIS</p>
          <p className="text-lg">{assistantMessage}</p>
        </div>

        {/* Controls */}
        <div className="mt-8">
          {!assistantStarted ? (
            <button
              onClick={startAssistant}
              className="px-10 py-3 rounded-full bg-cyan-500 text-black font-bold hover:bg-cyan-400"
            >
              Start Assistant
            </button>
          ) : (
            <button
              onClick={stopAssistant}
              className="px-10 py-3 rounded-full bg-red-500 text-white font-bold"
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
