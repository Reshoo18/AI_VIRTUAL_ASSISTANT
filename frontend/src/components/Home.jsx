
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

    // Refs
    const isSpeakingRef = useRef(false)
    const isRecognizingRef = useRef(false)
    const recognitionRef = useRef(null)
    const assistantTab = useRef(null)

    const safeRecognitionRef = useRef(null)
    const restartTimeoutRef = useRef(null)
    const networkErrorRef = useRef(false)
    const permissionDeniedRef = useRef(false)
    const processingRef = useRef(false)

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

    // Speak Function
    const speak = (text) => {

        if (!text) return

        const synth = window.speechSynthesis

        synth.cancel()

        isSpeakingRef.current = true

        // Stop recognition while speaking
        if (recognitionRef.current) {
            recognitionRef.current.stop()
        }

        const utterance = new SpeechSynthesisUtterance(text)

        utterance.lang = "hi-IN"
        utterance.rate = 1
        utterance.pitch = 1

        utterance.onend = () => {

            isSpeakingRef.current = false

            console.log("Speech ended")

            restartTimeoutRef.current = setTimeout(() => {

                if (
                    !isSpeakingRef.current &&
                    !isRecognizingRef.current
                ) {
                    safeRecognitionRef.current?.()
                }

            }, 1000)
        }

        utterance.onerror = (event) => {

            console.log("Speech Error:", event.error)

            isSpeakingRef.current = false

            restartTimeoutRef.current = setTimeout(() => {
                safeRecognitionRef.current?.()
            }, 1000)
        }

        synth.speak(utterance)
    }

    // Start Assistant Tab
    const startAssistant = () => {

        if (
            assistantTab.current &&
            !assistantTab.current.closed
        ) {

            assistantTab.current.focus()
            return
        }

        const tab = window.open('about:blank', '_blank')

        if (!tab) {

            alert("Please allow popups for this website")
            return
        }

        assistantTab.current = tab

        tab.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Jarvis Assistant</title>
            </head>

            <body style="
                background:#02023d;
                color:white;
                display:flex;
                justify-content:center;
                align-items:center;
                height:100vh;
                font-family:Arial;
            ">
                <h2>Jarvis is Ready...</h2>
            </body>
            </html>
        `)

        tab.document.close()

        console.log("Assistant tab opened successfully")
    }

    // Open Website
    const openInAssistantTab = (url) => {

        if (
            assistantTab.current &&
            !assistantTab.current.closed
        ) {

            assistantTab.current.location.href = url

        } else {

            console.log("Please click Start Assistant first")

            speak("Please start assistant first")
        }
    }

    // Handle Gemini Commands
    const handleCommand = (data) => {

        if (!data) {

            console.log("No command received")
            return
        }

        const { type, userInput, response } = data

        console.log("Command Type:", type)
        console.log("User Input:", userInput)

        // Google Search
        if (
            type === 'google-search' ||
            type === 'google_search'
        ) {

            const query = encodeURIComponent(userInput)

            openInAssistantTab(
                `https://www.google.com/search?q=${query}`
            )
        }

        // Calculator
        else if (
            type === 'calculator-open' ||
            type === 'calculator_open'
        ) {

            openInAssistantTab(
                'https://www.google.com/search?q=calculator'
            )
        }

        // Instagram
        else if (
            type === 'instagram-open' ||
            type === 'instagram_open'
        ) {

            openInAssistantTab(
                'https://www.instagram.com/'
            )
        }

        // Facebook
        else if (
            type === 'facebook-open' ||
            type === 'facebook_open'
        ) {

            openInAssistantTab(
                'https://www.facebook.com/'
            )
        }

        // Weather
        else if (
            type === 'weather-show' ||
            type === 'weather_show'
        ) {

            openInAssistantTab(
                'https://www.google.com/search?q=weather'
            )
        }

        // YouTube Search / Play
        else if (
            type === 'youtube-search' ||
            type === 'youtube_search' ||
            type === 'youtube-play' ||
            type === 'youtube_play'
        ) {

            const query = encodeURIComponent(userInput)

            openInAssistantTab(
                `https://www.youtube.com/results?search_query=${query}`
            )
        }

        else {

            console.log("Unknown command:", type)

        }

        // Speak Response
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
        recognition.interimResults = false
        recognition.lang = "en-IN"

        recognitionRef.current = recognition

        // Safe Recognition Start
        const safeRecognition = () => {

            if (
                !isSpeakingRef.current &&
                !isRecognizingRef.current &&
                !permissionDeniedRef.current
            ) {

                try {

                    recognition.start()

                    console.log("Recognition requested to start")

                } catch (err) {

                    if (err.name === "InvalidStateError") {

                        console.log("Recognition already running")

                    } else {

                        console.error("Start error:", err)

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

            console.log("Recognition ended")

            isRecognizingRef.current = false

            setListening(false)

            if (
                !isSpeakingRef.current &&
                !networkErrorRef.current &&
                !permissionDeniedRef.current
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

                console.log(
                    "Network issue: Will retry through fallback"
                )
            }

            if (
                e.error === "not-allowed" ||
                e.error === "service-not-allowed"
            ) {

                permissionDeniedRef.current = true

                console.log("Microphone permission denied")
            }

        }

        // Recognition Result
        recognition.onresult = async (e) => {

            const transcript =
                e.results[e.results.length - 1][0].transcript.trim()

            console.log("Heard:", transcript)

            console.log(
                "Assistant Name:",
                userData.assistantName
            )

            if (processingRef.current) return

            if (
                transcript.toLowerCase().includes(
                    userData.assistantName.trim().toLowerCase()
                )
            ) {

                processingRef.current = true

                try {

                    console.log("Sending command to Gemini...")

                    const data =
                        await getGeminiResponse(transcript)

                    console.log("Gemini Response:", data)

                    handleCommand(data)

                } catch (error) {

                    console.log("Gemini Error:", error)

                    speak("Sorry, something went wrong")

                } finally {

                    processingRef.current = false

                }
            }
        }

        // Start Listening
        safeRecognition()

        // Fallback Mechanism
        const fallback = setInterval(() => {

            if (
                !isSpeakingRef.current &&
                !isRecognizingRef.current &&
                !permissionDeniedRef.current
            ) {

                console.log("Fallback: Restarting recognition")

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

            setListening(false)

            recognitionRef.current = null

            safeRecognitionRef.current = null

            isRecognizingRef.current = false
            isSpeakingRef.current = false
            processingRef.current = false

            window.speechSynthesis.cancel()
        }

    }, [userData?.assistantName, getGeminiResponse])

    return (

        <div className='w-full h-[100vh] bg-gradient-to-t from-[black] to-[#02023d] flex justify-center items-center flex-col'>

            {/* Logout Button */}

            <button
                className='min-w-[150px] h-[60px] mt-[30px] text-black font-semibold absolute top-[20px] right-[20px] bg-white rounded-full text-[19px]'
                onClick={handleLogOut}
            >
                Log Out
            </button>

            {/* Customize Assistant */}

            <button
                className='min-w-[150px] h-[60px] mt-[30px] text-black font-semibold bg-white absolute top-[100px] right-[20px] rounded-full text-[19px] px-[20px] py-[10px]'
                onClick={() => navigate("/customize")}
            >
                Customize your Assistant
            </button>

            {/* Start Assistant */}

            <button
                onClick={startAssistant}
                className='min-w-[150px] h-[60px] mt-[30px] text-black font-semibold absolute top-[180px] right-[20px] bg-green-400 rounded-full text-[19px] px-[20px]'
            >
                Start Assistant
            </button>

            {/* Assistant Image */}

            <div className='w-[300px] h-[400px] flex justify-center items-center overflow-hidden rounded-4xl shadow-lg'>

                <img
                    src={userData?.assistantImage}
                    alt="Assistant"
                    className='h-full object-cover'
                />

            </div>

            {/* Assistant Name */}

            <h1 className='text-white text-[18px] font-semibold mt-[10px]'>

                Hello, I am {userData?.assistantName}

            </h1>

            {/* Listening Status */}

            <h2 className='text-white text-[16px] mt-[15px]'>

                {listening
                    ? "Jarvis is Listening..."
                    : "Jarvis is Waiting..."}

            </h2>

        </div>
    )
}

export default Home
