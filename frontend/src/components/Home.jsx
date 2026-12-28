
import React, {
    useContext,
    useEffect,
    useRef,
    useState
} from 'react'

import { userDataContext } from '../context/UserContext'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

function Home() {

    const {
        userData,
        serverUrl,
        setUserData,
        getGeminiResponse
    } = useContext(userDataContext)

    const navigate = useNavigate()

    const [listening, setListening] = useState(false)
    const [assistantStarted, setAssistantStarted] = useState(false)
    const [isSpeaking, setIsSpeaking] = useState(false)

    const [heardText, setHeardText] = useState("")
    const [assistantMessage, setAssistantMessage] = useState("")
    const [pendingLink, setPendingLink] = useState(null)

    const recognitionRef = useRef(null)
    const safeRecognitionRef = useRef(null)

    const isSpeakingRef = useRef(false)
    const isRecognizingRef = useRef(false)
    const assistantStartedRef = useRef(false)
    const processingRef = useRef(false)

    const restartTimeoutRef = useRef(null)
    const permissionDeniedRef = useRef(false)

    // LOGOUT
    const handleLogOut = async () => {
        stopAssistant()

        try {
            await axios.get(`${serverUrl}/api/auth/logout`, {
                withCredentials: true
            })

            setUserData(null)
            navigate('/signin')

        } catch (error) {
            console.log("Logout Error:", error)
        }
    }

    // START ASSISTANT
    const startAssistant = () => {

        assistantStartedRef.current = true
        permissionDeniedRef.current = false

        setAssistantStarted(true)
        setHeardText("")
        setPendingLink(null)

        setAssistantMessage("Hello! How can I help you?")
    }

    // STOP ASSISTANT
    const stopAssistant = () => {

        assistantStartedRef.current = false

        setAssistantStarted(false)
        setListening(false)
        setIsSpeaking(false)

        isSpeakingRef.current = false
        isRecognizingRef.current = false
        processingRef.current = false

        clearTimeout(restartTimeoutRef.current)

        window.speechSynthesis.cancel()

        recognitionRef.current?.stop()

        setAssistantMessage("Assistant stopped.")
    }

    // SPEAK FUNCTION
    const speak = (text) => {

        if (!text) return

        window.speechSynthesis.cancel()

        isSpeakingRef.current = true
        setIsSpeaking(true)

        recognitionRef.current?.stop()

        const utterance = new SpeechSynthesisUtterance(text)

        utterance.lang = "en-IN"
        utterance.rate = 1
        utterance.pitch = 1

        utterance.onend = () => {

            isSpeakingRef.current = false
            setIsSpeaking(false)

            if (assistantStartedRef.current) {

                restartTimeoutRef.current = setTimeout(() => {
                    safeRecognitionRef.current?.()
                }, 1000)
            }
        }

        utterance.onerror = () => {

            isSpeakingRef.current = false
            setIsSpeaking(false)

            if (assistantStartedRef.current) {
                safeRecognitionRef.current?.()
            }
        }

        window.speechSynthesis.speak(utterance)
    }

    // OPEN WEBSITE IN NEW TAB
    const openWebsite = (url) => {

        console.log("Opening:", url)

        const newTab = window.open(url, "_blank")

        if (newTab) {

            newTab.opener = null
            setPendingLink(null)

        } else {

            // Popup blocked: show manual open button
            setPendingLink(url)

            setAssistantMessage(
                "Browser blocked the new tab. Click Open Website below."
            )
        }
    }

    // HANDLE GEMINI COMMAND
    const handleCommand = (data) => {

        if (!data) return

        const {
            type,
            userInput,
            response
        } = data

        console.log("Command Type:", type)
        console.log("User Input:", userInput)

        const commandType = type?.toLowerCase()

        let targetUrl = null

        // YOUTUBE SEARCH
        if (
            commandType === "youtube-search" ||
            commandType === "youtube_search" ||
            commandType === "youtube-play" ||
            commandType === "youtube_play"
        ) {

            const query = encodeURIComponent(userInput || "")

            targetUrl = query
                ? `https://www.youtube.com/results?search_query=${query}`
                : "https://www.youtube.com/"
        }

        // GOOGLE SEARCH
        else if (
            commandType === "google-search" ||
            commandType === "google_search"
        ) {

            const query = encodeURIComponent(userInput || "")

            targetUrl = `https://www.google.com/search?q=${query}`
        }

        // INSTAGRAM
        else if (
            commandType === "instagram-open" ||
            commandType === "instagram_open"
        ) {

            targetUrl = "https://www.instagram.com/"
        }

        // FACEBOOK
        else if (
            commandType === "facebook-open" ||
            commandType === "facebook_open"
        ) {

            targetUrl = "https://www.facebook.com/"
        }

        // WEATHER
        else if (
            commandType === "weather-show" ||
            commandType === "weather_show"
        ) {

            const query = encodeURIComponent(
                userInput || "today weather"
            )

            targetUrl = `https://www.google.com/search?q=${query}`
        }

        // CALCULATOR
        else if (
            commandType === "calculator-open" ||
            commandType === "calculator_open"
        ) {

            targetUrl = "https://www.google.com/search?q=calculator"
        }

        setAssistantMessage(
            response || "Command completed."
        )

        // Open website immediately after Gemini response
        if (targetUrl) {
            openWebsite(targetUrl)
        }

        if (response) {
            speak(response)
        }
    }

    // SPEECH RECOGNITION
    useEffect(() => {

        if (!assistantStarted || !userData?.assistantName) {
            return
        }

        const SpeechRecognition =
            window.SpeechRecognition ||
            window.webkitSpeechRecognition

        if (!SpeechRecognition) {

            setAssistantMessage(
                "Speech recognition is not supported in this browser."
            )

            return
        }

        const recognition = new SpeechRecognition()

        recognition.continuous = true
        recognition.interimResults = true
        recognition.lang = "en-IN"

        recognitionRef.current = recognition

        // SAFE RECOGNITION
        const safeRecognition = () => {

            if (
                assistantStartedRef.current &&
                !isSpeakingRef.current &&
                !isRecognizingRef.current &&
                !permissionDeniedRef.current
            ) {

                try {
                    recognition.start()
                } catch (error) {

                    if (error.name !== "InvalidStateError") {
                        console.log("Recognition Start Error:", error)
                    }
                }
            }
        }

        safeRecognitionRef.current = safeRecognition

        // ON START
        recognition.onstart = () => {

            console.log("Recognition Started")

            isRecognizingRef.current = true
            setListening(true)
        }

        // ON END
        recognition.onend = () => {

            console.log("Recognition Ended")

            isRecognizingRef.current = false
            setListening(false)

            if (
                assistantStartedRef.current &&
                !isSpeakingRef.current &&
                !permissionDeniedRef.current
            ) {

                clearTimeout(restartTimeoutRef.current)

                restartTimeoutRef.current = setTimeout(() => {
                    safeRecognition()
                }, 1000)
            }
        }

        // ON ERROR
        recognition.onerror = (event) => {

            console.log("Recognition Error:", event.error)

            if (
                event.error === "not-allowed" ||
                event.error === "service-not-allowed"
            ) {

                permissionDeniedRef.current = true

                setAssistantMessage(
                    "Please allow microphone permission."
                )
            }

            if (event.error === "network") {

                setAssistantMessage(
                    "Speech network error. Trying again..."
                )
            }
        }

        // ON RESULT
        recognition.onresult = async (event) => {

            let finalTranscript = ""
            let interimTranscript = ""

            for (
                let i = event.resultIndex;
                i < event.results.length;
                i++
            ) {

                const transcript =
                    event.results[i][0].transcript

                if (event.results[i].isFinal) {
                    finalTranscript += transcript
                } else {
                    interimTranscript += transcript
                }
            }

            if (interimTranscript) {
                setHeardText(interimTranscript)
            }

            if (!finalTranscript.trim()) return

            const transcript = finalTranscript.trim()

            setHeardText(transcript)

            console.log("Heard:", transcript)

            if (processingRef.current) return

            const assistantName =
                userData.assistantName.trim().toLowerCase()

            if (
                transcript.toLowerCase().includes(assistantName)
            ) {

                processingRef.current = true

                try {

                    setAssistantMessage("Thinking...")

                    const data =
                        await getGeminiResponse(transcript)

                    console.log("Gemini Response:", data)

                    handleCommand(data)

                } catch (error) {

                    console.log("Gemini Error:", error)

                    setAssistantMessage(
                        "Something went wrong. Please try again."
                    )

                    speak("Something went wrong.")

                } finally {

                    processingRef.current = false
                }
            }
        }

        safeRecognition()

        // FALLBACK
        const fallback = setInterval(() => {

            if (
                assistantStartedRef.current &&
                !isSpeakingRef.current &&
                !isRecognizingRef.current &&
                !permissionDeniedRef.current
            ) {

                console.log("Fallback: Restarting recognition")

                safeRecognition()
            }

        }, 10000)

        // CLEANUP
        return () => {

            clearInterval(fallback)
            clearTimeout(restartTimeoutRef.current)

            recognition.onresult = null
            recognition.onstart = null
            recognition.onend = null
            recognition.onerror = null

            recognition.stop()

            recognitionRef.current = null
            safeRecognitionRef.current = null

            isRecognizingRef.current = false
        }

    }, [
        assistantStarted,
        userData?.assistantName,
        getGeminiResponse
    ])

    return (

        <div className="min-h-screen w-full bg-gradient-to-b from-[#02023d] to-black flex flex-col items-center justify-center px-4 py-10 relative">

            {/* TOP BUTTONS */}
            <div className="absolute top-5 right-5 flex gap-3">

                <button
                    onClick={() => navigate("/customize")}
                    className="bg-white text-black px-5 py-3 rounded-full font-semibold"
                >
                    Customize
                </button>

                <button
                    onClick={handleLogOut}
                    className="bg-white text-black px-5 py-3 rounded-full font-semibold"
                >
                    Log Out
                </button>

            </div>

            {/* ROBOT IMAGE */}
            <div className="w-52 h-64 sm:w-60 sm:h-72 rounded-3xl overflow-hidden shadow-[0_0_35px_rgba(168,85,247,0.5)] mt-20">

                <img
                    src={userData?.assistantImage}
                    alt="Jarvis"
                    className="w-full h-full object-cover"
                />

            </div>

            <h1 className="text-white text-2xl font-bold mt-5">
                Hello, I am {userData?.assistantName}
            </h1>

            {/* ANIMATION */}
            <div className="relative flex items-center justify-center w-40 h-40 mt-6">

                <div
                    className={`absolute inset-0 rounded-full border-2 ${
                        isSpeaking
                            ? "border-purple-400 animate-ping"
                            : listening
                                ? "border-cyan-400 animate-pulse"
                                : "border-blue-900"
                    }`}
                />

                <div
                    className={`absolute w-28 h-28 rounded-full border-4 ${
                        isSpeaking
                            ? "border-purple-500 animate-spin"
                            : listening
                                ? "border-cyan-400 animate-pulse"
                                : "border-blue-900"
                    }`}
                />

                <div
                    className={`w-20 h-20 rounded-full flex items-center justify-center text-3xl ${
                        isSpeaking
                            ? "bg-purple-600"
                            : listening
                                ? "bg-cyan-600"
                                : "bg-blue-950"
                    }`}
                >
                    {isSpeaking ? "🔊" : listening ? "🎙️" : "🤖"}
                </div>

            </div>

            {/* STATUS */}
            <h2 className="text-white text-lg font-semibold mt-4">
                {isSpeaking
                    ? "Jarvis is Speaking..."
                    : listening
                        ? "Jarvis is Listening..."
                        : assistantStarted
                            ? "Jarvis is Waiting..."
                            : "Jarvis is Sleeping..."}
            </h2>

            {/* USER TEXT */}
            <div className="w-full max-w-lg mt-6 bg-white/10 border border-white/20 rounded-xl p-4">

                <h3 className="text-cyan-400 font-semibold mb-2">
                    You said:
                </h3>

                <p className="text-white break-words">
                    {heardText || "Your voice will appear here..."}
                </p>

            </div>

            {/* JARVIS RESPONSE */}
            <div className="w-full max-w-lg mt-3 bg-purple-500/10 border border-purple-400/30 rounded-xl p-4">

                <h3 className="text-purple-300 font-semibold mb-2">
                    Jarvis:
                </h3>

                <p className="text-white break-words">
                    {assistantMessage || "Waiting for your command..."}
                </p>

            </div>

            {/* POPUP BLOCK FALLBACK */}
            {pendingLink && (

                <button
                    onClick={() => {
                        window.open(pendingLink, "_blank")
                    }}
                    className="mt-4 bg-blue-500 hover:bg-blue-400 text-white font-bold px-8 py-3 rounded-full"
                >
                    Open Website
                </button>

            )}

            {/* START / STOP */}
            {!assistantStarted ? (

                <button
                    onClick={startAssistant}
                    className="mt-6 bg-green-500 hover:bg-green-400 text-black font-bold px-10 py-4 rounded-full"
                >
                    Start Assistant
                </button>

            ) : (

                <button
                    onClick={stopAssistant}
                    className="mt-6 bg-red-500 hover:bg-red-400 text-white font-bold px-10 py-4 rounded-full"
                >
                    Stop Assistant
                </button>

            )}

        </div>
    )
}

export default Home
