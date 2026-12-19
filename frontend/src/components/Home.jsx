import React, { useContext, useEffect } from 'react'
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

    const handleLogOut = async () => {
        try {
            await axios.get(`${serverUrl}/api/auth/logout`, {
                withCredentials: true
            })

            setUserData(null)
            navigate("/signin")

        } catch (error) {
            console.log(error)
        }
    }

    const speak = (text) => {
        const utterance = new SpeechSynthesisUtterance(text)
        utterance.lang = "en-US"
        window.speechSynthesis.speak(utterance)
    }


const handleCommand = (data) => {
    const { type, userInput, response } = data;

    speak(response);

    if (type === 'google_search') {
        const query = encodeURIComponent(userInput);
        window.open(`https://www.google.com/search?q=${query}`, '_blank');
    }

    if (type === 'calculator_open') {
        window.open('https://www.google.com/search?q=calculator', '_blank');
    }

    if (type === "instagram_open") {
        window.open('https://www.instagram.com/', '_blank');
    }

    // Facebook open
    if (type === 'facebook_open') {
        window.open('https://www.facebook.com/', '_blank');
    }

    // Weather search
    if (type === "weather_show") {
        window.open('https://www.google.com/search?q=weather', '_blank');
    }

    // YouTube search and play
    if (type === 'youtube_search' || type === 'youtube_play') {
        const query = encodeURIComponent(userInput);
        window.open(`https://www.youtube.com/results?search_query=${query}`, '_blank');
    }
};


    useEffect(() => {

        if (!userData?.assistantName) return

        const SpeechRecognition =
            window.SpeechRecognition || window.webkitSpeechRecognition

        if (!SpeechRecognition) {
            console.log("Speech Recognition not supported")
            return
        }

        const recognition = new SpeechRecognition()

        recognition.continuous = true
        recognition.lang = "en-US"

        recognition.onstart = () => {
            console.log("Assistant is listening...")
        }

        recognition.onerror = (e) => {
            console.log("Speech Recognition Error:", e.error)
        }

        recognition.onresult = async (e) => {

            const transcript = e.results[e.results.length - 1][0].transcript.trim()

            console.log("heard:", transcript)
            console.log("Assistant Name:", userData.assistantName)

            if (
                transcript.toLowerCase().includes(
                    userData.assistantName.trim().toLowerCase()
                )
            ) {
                try {

                    const data = await getGeminiResponse(transcript)

                    console.log("Gemini Response:", data)

                    if (data?.response) {
                        speak(data.response)
                    }

                } catch (error) {
                    console.log(error)
                }
            }
        }

        recognition.start()

        return () => {
            recognition.onresult = null
            recognition.stop()
        }

    }, [userData?.assistantName, getGeminiResponse])

    return (
        <div className='w-full h-[100vh] bg-gradient-to-t from-[black] to-[#02023d] flex justify-center items-center flex-col'>

            <button
                className='min-w-[150px] h-[60px] mt-[30px] text-black font-semibold absolute top-[20px] right-[20px] bg-white rounded-full text-[19px]'
                onClick={handleLogOut}
            >
                Log Out
            </button>

            <button
                className='min-w-[150px] h-[60px] mt-[30px] text-black font-semibold bg-white absolute top-[100px] right-[20px] rounded-full text-[19px] px-[20px] py-[10px]'
                onClick={() => navigate("/customize")}
            >
                Customize your Assistant
            </button>

            <div className='w-[300px] h-[400px] flex justify-center items-center overflow-hidden rounded-4xl shadow-lg'>

                <img
                    src={userData?.assistantImage}
                    alt="Assistant"
                    className='h-full object-cover'
                />

            </div>

            <h1 className='text-white text-[18px] font-semibold mt-[10px]'>
                Hello, I am {userData?.assistantName}
            </h1>

        </div>
    )
}

export default Home