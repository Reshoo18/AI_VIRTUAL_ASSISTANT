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
            command,
            userName,
            assistantName
        )

        const jsonMatch = result.match(/{[\s\S]*}/)

        if (!jsonMatch) {
            return res.status(400).json({
                response: "Sorry, I can't understand"
            })
        }

        const gemResult = JSON.parse(jsonMatch[0])

        return res.status(200).json(gemResult)

    } catch (error) {
        console.log(error)

        return res.status(500).json({
            message: "askToAssistant error"
        })
    }
}

export  {getCurrentUser,updateAssistant}