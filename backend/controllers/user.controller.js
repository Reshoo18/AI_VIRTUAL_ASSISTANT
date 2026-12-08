import geminiResponse from "../gemini.js"
import User from "../models/user.model.js"

 const getCurrentUser=async(req,res)=>{

    try {
        const userId=req.userId
        
        const user= await User.findById(userId).select("-password")
        if(!user){
         return   res.status(400).json({message:"user not foundn "})
        }
        return res.status(200).json(user)
    } catch (error) {
        console.log(error)
        return res.status(400).json({message:"Update Assistant err"})
    }
}


 const updateAssistant=async(req,res)=>{
    try {
        const {assistantName, imageUrl} = req.body
let assistantImage;

if(req.file){
    assistantImage = await uploadOnCloudinary(req.file.path)
}else{
    assistantImage = imageUrl
}

const user = await User.findByIdAndUpdate(req.userId, {
    assistantName, assistantImage
}, {returnDocument: "after"}).select("-password")

return res.status(200).json(user)
    } catch (error) {
         console.log(error)
        return res.status(400).json({message:"get gurrent user"})
    }
}

export const askToAssistant = async (req, res) => {
    try {
        const {command} = req.body

        const user = await User.findById(req.userId)

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            })
        }

        const userName = user.name
        const assistantName = user.assistantName

        const result = await geminiResponse(
            command, userName, assistantName
        )

        const jsonMatch = result.match(/{[\s\S]*}/)

        if (!jsonMatch) {
            return res.status(400).json({
                response: "Sorry, I can't understand"
            })
        }

        const gemResult = JSON.parse(jsonMatch[0])
        const type = gemResult.type
        const userInput = gemResult.userInput || gemResult.userinput

        switch (type) {

            case "get_date":
            case "get-date":
                return res.json({
                    type,
                    userInput,
                    response: `current date is ${moment().format("YYYY-MM-DD")}`
                })

            case "get_time":
            case "get-time":
                return res.json({
                    type,
                    userInput,
                    response: `current time is ${moment().format("hh:mm A")}`
                })

            case "get_day":
            case "get-day":
                return res.json({
                    type,
                    userInput,
                    response: `today is ${moment().format("dddd")}`
                })

            case "get_month":
            case "get-month":
                return res.json({
                    type,
                    userInput,
                    response: `current month is ${moment().format("MMMM")}`
                })

            case "google_search":
            case "youtube_search":
            case "youtube_play":
            case "general":
            case "calculator_open":
            case "instagram_open":
            case "facebook_open":
            case "weather-show":
                return res.json({
                    type,
                    userInput,
                    response: gemResult.response
                })

            default:
                return res.status(400).json({
                    response: "I didn't understand your command"
                })
        }

    } catch (error) {
        console.log(error)

        return res.status(500).json({
            response: "askToAssistant error"
        })
    }
}
export  {getCurrentUser,updateAssistant }