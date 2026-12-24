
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

    // States
    const [listening, setListening] = useState(false)
    const [assistantStarted, setAssistantStarted] = useState(false)
    const [isSpeaking, setIsSpeaking] = useState(false)
    const [heardText, setHeardText] = useState("")
    const [assistantMessage, setAssistantMessage] = useState("")

    // Refs
    const isSpeakingRef = useRef(false)
    const isRecognizingRef = useRef(false)
    const recognitionRef = useRef(null)
    const safeRecognitionRef = useRef(null)
    const restartTimeoutRef = useRef(null)
    const assistantStartedRef = useRef(false)
    const processingRef = useRef(false)
    const permissionDeniedRef = useRef(false)
    const networkErrorRef = useRef(false)

    // Logout Function
    const handleLogOut = async () => {

        try {
            await axios.get(`${serverUrl}/api/auth/logout`, {
                withCredentials: true
            })

            setUserData(null)
            navigate("/signin")

        } catch (error) {
            console.log("Logout Error:", error)
        }
    }

    // Start Assistant
    const startAssistant = () => {

        assistantStartedRef.current = true
        permissionDeniedRef.current = false

        setAssistantStarted(true)
        setAssistantMessage("Hello! I am ready to help you.")
    }

    // Stop Assistant
    const stopAssistant = () => {

        assistantStartedRef.current = false

        setAssistantStarted(false)
        setListening(false)
        setIsSpeaking(false)

        isSpeakingRef.current = false
        isRecognizingRef.current = false

        clearTimeout(restartTimeoutRef.current)

        recognitionRef.current?.stop()

        window.speechSynthesis.cancel()

        setAssistantMessage("Assistant stopped.")
    }

    // Speak Function
    const speak = (text) => {

        if (!text) return

        const synth = window.speechSynthesis

        synth.cancel()

        isSpeakingRef.current = true
        setIsSpeaking(true)

        recognitionRef.current?.stop()

        const utterance = new SpeechSynthesisUtterance(text)

        utterance.lang = "hi-IN"
        utterance.rate = 1
        utterance.pitch = 1

        utterance.onend = () => {

            isSpeakingRef.current = false
            setIsSpeaking(false)

            console.log("Speech ended")

            if (assistantStartedRef.current) {

                restartTimeoutRef.current = setTimeout(() => {

                    safeRecognitionRef.current?.()

                }, 1000)
            }
        }

        utterance.onerror = (event) => {

            console.log("Speech Error:", event.error)

            isSpeakingRef.current = false
            setIsSpeaking(false)

            if (assistantStartedRef.current) {
                safeRecognitionRef.current?.()
            }
        }

        synth.speak(utterance)
    }

    // Open Website on command
    const openWebsite = (url) => {

        window.open(url, "_blank")

    }

    // Handle Gemini Commands
    const handleCommand = (data) => {

        if (!data) return

        const { type, userInput, response } = data

        console.log("Command Type:", type)
        console.log("User Input:", userInput)

        if (
            type === 'google-search' ||
            type === 'google_search'
        ) {

            const query = encodeURIComponent(userInput)

            openWebsite(
                `https://www.google.com/search?q=${query}`
            )
        }

        else if (
            type === 'calculator-open' ||
            type === 'calculator_open'
        ) {

            openWebsite(
                'https://www.google.com/search?q=calculator'
            )
        }

        else if (
            type === 'instagram-open' ||
            type === 'instagram_open'
        ) {

            openWebsite('https://www.instagram.com/')
        }

        else if (
            type === 'facebook-open' ||
            type === 'facebook_open'
        ) {

            openWebsite('https://www.facebook.com/')
        }

        else if (
            type === 'weather-show' ||
            type === 'weather_show'
        ) {

            openWebsite(
                'https://www.google.com/search?q=weather'
            )
        }

        else if (
            type === 'youtube-search' ||
            type === 'youtube_search' ||
            type === 'youtube-play' ||
            type === 'youtube_play'
        ) {

            const query = encodeURIComponent(userInput)

            openWebsite(
                `https://www.youtube.com/results?search_query=${query}`
            )
        }

        // Show Gemini response
        setAssistantMessage(response || "Command completed.")

        // Speak response
        speak(response)
    }

    // Voice Recognition
    useEffect(() => {

        if (!userData?.assistantName) return

        const SpeechRecognition =
            window.SpeechRecognition ||
            window.webkitSpeechRecognition

        if (!SpeechRecognition) {

            console.log("Speech Recognition not supported")
            return
        }

        const recognition = new SpeechRecognition()

        recognition.continuous = true
        recognition.interimResults = true
        recognition.lang = "en-IN"

        recognitionRef.current = recognition

        // Safe Recognition
        const safeRecognition = () => {

            if (
                assistantStartedRef.current &&
                !isSpeakingRef.current &&
                !isRecognizingRef.current &&
                !permissionDeniedRef.current
            ) {

                try {

                    recognition.start()

                    console.log("Recognition requested to start")

                } catch (err) {

                    if (err.name !== "InvalidStateError") {
                        console.error("Start Error:", err)
                    }
                }
            }
        }

        safeRecognitionRef.current = safeRecognition

        // Recognition Started
        recognition.onstart = () => {

            console.log("Recognition Started")

            isRecognizingRef.current = true
            networkErrorRef.current = false

            setListening(true)
        }

        // Recognition Ended
        recognition.onend = () => {

            console.log("Recognition Ended")

            isRecognizingRef.current = false

            setListening(false)

            if (
                assistantStartedRef.current &&
                !isSpeakingRef.current &&
                !permissionDeniedRef.current &&
                !networkErrorRef.current
            ) {

                restartTimeoutRef.current = setTimeout(() => {
                    safeRecognition()
                }, 1000)
            }
        }

        // Recognition Error
        recognition.onerror = (e) => {

            console.log("Speech Recognition Error:", e.error)

            if (e.error === "network") {

                networkErrorRef.current = true

                console.log("Network Error: Retrying through fallback")
            }

            if (
                e.error === "not-allowed" ||
                e.error === "service-not-allowed"
            ) {

                permissionDeniedRef.current = true

                setListening(false)

                setAssistantMessage(
                    "Please allow microphone permission."
                )
            }
        }

        // Recognition Result
        recognition.onresult = async (e) => {

            let finalTranscript = ""

            let interimTranscript = ""

            for (
                let i = e.resultIndex;
                i < e.results.length;
                i++
            ) {

                const transcript = e.results[i][0].transcript

                if (e.results[i].isFinal) {

                    finalTranscript += transcript

                } else {

                    interimTranscript += transcript

                }
            }

            // Show live user speech
            if (interimTranscript) {
                setHeardText(interimTranscript)
            }

            if (!finalTranscript.trim()) return

            const transcript = finalTranscript.trim()

            setHeardText(transcript)

            console.log("Heard:", transcript)

            if (processingRef.current) return

            if (
                transcript.toLowerCase().includes(
                    userData.assistantName.trim().toLowerCase()
                )
            ) {

                processingRef.current = true

                try {

                    setAssistantMessage("Thinking...")

                    console.log("Sending command to Gemini...")

                    const data =
                        await getGeminiResponse(transcript)

                    console.log("Gemini Response:", data)

                    handleCommand(data)

                } catch (error) {

                    console.log("Gemini Error:", error)

                    setAssistantMessage(
                        "Sorry, something went wrong."
                    )

                    speak("Sorry, something went wrong")

                } finally {

                    processingRef.current = false

                }
            }
        }

        // Start only after button click
        if (assistantStarted) {
            safeRecognition()
        }

        // Fallback Mechanism
        const fallback = setInterval(() => {

            if (
                assistantStartedRef.current &&
                !isSpeakingRef.current &&
                !isRecognizingRef.current &&
                !permissionDeniedRef.current
            ) {

                console.log("Fallback: Checking recognition")

                networkErrorRef.current = false

                safeRecognition()
            }

        }, 10000)

        // Cleanup
        return () => {

            console.log("Cleaning up recognition")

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

        <div className='w-full min-h-screen bg-gradient-to-t from-black to-[#02023d] flex justify-center items-center flex-col relative overflow-hidden px-4 py-10'>

            {/* Logout */}
            <button
                className='absolute top-5 right-5 bg-white text-black font-semibold rounded-full px-8 py-4'
                onClick={handleLogOut}
            >
                Log Out
            </button>

            {/* Customize */}
            <button
                className='absolute top-24 right-5 bg-white text-black font-semibold rounded-full px-5 py-4'
                onClick={() => navigate("/customize")}
            >
                Customize your Assistant
            </button>

            {/* Assistant Image */}
            <div className='w-[220px] h-[280px] sm:w-[280px] sm:h-[350px] rounded-[35px] overflow-hidden shadow-[0_0_40px_rgba(168,85,247,0.5)] mt-24 sm:mt-10'>

                <img
                    src={userData?.assistantImage}
                    alt="Assistant"
                    className='w-full h-full object-cover'
                />

            </div>

            {/* Assistant Name */}
            <h1 className='text-white text-2xl font-bold mt-5'>
                Hello, I am {userData?.assistantName}
            </h1>

            {/* Animated Circle */}
            <div className='relative flex justify-center items-center w-[190px] h-[190px] mt-8'>

                {/* Outer Ring */}
                {assistantStarted && (
                    <div
                        className={`absolute inset-0 rounded-full border-2 ${
                            isSpeaking
                                ? 'border-purple-400 animate-ping'
                                : 'border-cyan-400 animate-pulse'
                        }`}
                    />
                )}

                {/* Middle Ring */}
                <div
                    className={`absolute w-[145px] h-[145px] rounded-full border-4 ${
                        isSpeaking
                            ? 'border-purple-500 animate-spin'
                            : listening
                                ? 'border-cyan-400 animate-pulse'
                                : 'border-blue-900'
                    }`}
                />

                {/* Inner Circle */}
                <div
                    className={`w-[100px] h-[100px] rounded-full flex justify-center items-center ${
                        isSpeaking
                            ? 'bg-purple-600 shadow-[0_0_50px_#a855f7]'
                            : listening
                                ? 'bg-cyan-600 shadow-[0_0_50px_#06b6d4]'
                                : 'bg-blue-950'
                    }`}
                >
                    <span className='text-white text-4xl'>
                        {isSpeaking ? '🔊' : listening ? '🎙️' : '🤖'}
                    </span>
                </div>

            </div>

            {/* Assistant Status */}
            <h2 className='text-white text-xl font-semibold mt-5'>
                {isSpeaking
                    ? "Jarvis is Speaking..."
                    : listening
                        ? "Jarvis is Listening..."
                        : assistantStarted
                            ? "Jarvis is Waiting..."
                            : "Jarvis is Sleeping..."}
            </h2>

            {/* User Speech Text */}
            <div className='w-full max-w-xl mt-7 bg-white/10 border border-white/20 rounded-2xl p-5'>

                <h3 className='text-cyan-400 font-semibold mb-2'>
                    You said:
                </h3>

                <p className='text-white text-lg min-h-8 break-words'>
                    {heardText || "Your voice will appear here..."}
                </p>

            </div>

            {/* Assistant Response */}
            <div className='w-full max-w-xl mt-4 bg-purple-500/10 border border-purple-400/30 rounded-2xl p-5'>

                <h3 className='text-purple-300 font-semibold mb-2'>
                    Jarvis:
                </h3>

                <p className='text-white text-lg min-h-8 break-words'>
                    {assistantMessage || "Waiting for your command..."}
                </p>

            </div>

            {/* Start / Stop Buttons */}
            {!assistantStarted ? (

                <button
                    onClick={startAssistant}
                    className='mt-8 px-12 py-4 bg-green-500 hover:bg-green-400 text-black font-bold text-xl rounded-full shadow-lg'
                >
                    Start Assistant
                </button>

            ) : (

                <button
                    onClick={stopAssistant}
                    className='mt-8 px-12 py-4 bg-red-500 hover:bg-red-400 text-white font-bold text-xl rounded-full shadow-lg'
                >
                    Stop Assistant
                </button>

            )}

        </div>
    )
}

export default Home
