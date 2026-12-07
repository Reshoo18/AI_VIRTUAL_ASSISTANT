import express from "express"
import dotenv from "dotenv"
dotenv.config()
import connectDB from "./config/db.js"
import authRouter from "./routes/auth.router.js"
import cookieParser from "cookie-parser"
import cors from "cors"
import userRouter from "./routes/user.router.js"
import geminiResponse from "./gemini.js"


const app=express()
const PORT=process.env.PORT || 8000
app.use(express.json())
app.use(cors({
    origin:"http://localhost:5173",
    credentials:true
}))
app.use(cookieParser())
app.use("/api/auth",authRouter)
app.use("/api/user",userRouter)
app.get("/", async (req, res) => {
    let prompt = req.query.prompt
    let data = await geminiResponse(prompt)
    res.json(data)
})

app.listen(PORT,()=>{
    connectDB()
    console.log(`server at listening at this port ${PORT}`)
})

