import axios from "axios"

// Automatic retry for 503 error
const requestWithRetry = async (url, body, config) => {

    for (let i = 0; i < 3; i++) {
        try {
            return await axios.post(url, body, config)

        } catch (error) {

            if (error.response?.status !== 503 || i === 2) {
                throw error
            }

            console.log(`Gemini server busy. Retry ${i + 1}...`)

            await new Promise(resolve =>
                setTimeout(resolve, 2000 * (2 ** i))
            )
        }
    }
}

const geminiResponse = async (command, assistantName, userName) => {
    try {

        const prompt = `You are a virtual assistant named ${assistantName} created by ${userName}.
You are not Google. You will now behave like a voice-enabled assistant.

Your task is to understand the user's natural language input and respond with a JSON object like this:

{
    "type": "general",
    "userinput": "<original user input>",
    "response": "<a short spoken response to read out loud to the user>"
}

Available types:

- "general": if it's a factual or informational question.
- "google-search": if user wants to search something on Google.
- "youtube-search": if user wants to search something on YouTube.
- "youtube-play": if user wants to directly play a video or song.
- "calculator-open": if user wants to open a calculator.
- "instagram-open": if user wants to open Instagram.
- "facebook-open": if user wants to open Facebook.
- "weather-show": if user wants to know weather.
- "get-time": if user asks for current time.
- "get-date": if user asks for today's date.
- "get-day": if user asks what day it is.
- "get-month": if user asks for the current month.

Instructions:

- Determine the correct type based on the user's command.
- Remove your assistant name from userinput if it exists.
- For Google or YouTube searches, userinput should contain only the search query.
- Response should be short, natural and voice-friendly.
- If someone asks who created you, always use the name ${userName}.
- Respond in the same language as the user's command.
- Only respond with a valid JSON object.
- Do not include markdown or code blocks.

Now your user input is: ${command}
`;

        const apiUrl = process.env.GEMINI_API_URL
        const apiKey = process.env.GEMINI_API_KEY

        if (!apiUrl || !apiKey) {
            throw new Error("Gemini API URL or API Key is missing")
        }

        const result = await requestWithRetry(
            apiUrl,
            {
                contents: [
                    {
                        parts: [
                            {
                                text: prompt
                            }
                        ]
                    }
                ],

                generationConfig: {
                    responseMimeType: "application/json"
                }
            },
            {
                headers: {
                    "Content-Type": "application/json",
                    "x-goog-api-key": apiKey
                },
                timeout: 15000
            }
        )

        const text = result.data?.candidates?.[0]?.content?.parts
            ?.filter(part => !part.thought)
            .map(part => part.text || "")
            .join("")

        if (!text) {
            throw new Error("Gemini returned an empty response")
        }

        console.log("Gemini Response:", text)

        return text

    } catch (error) {

        console.log(
            "Gemini API Error:",
            error.response?.data || error.message
        )

        // Safe error without exposing API key
        const safeError = new Error(
            error.response?.data?.error?.message || error.message
        )

        safeError.status = error.response?.status || 500

        throw safeError
    }
}

export default geminiResponse