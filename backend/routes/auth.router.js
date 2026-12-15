import express from "express"
import { Login, LogOut, signUp } from "../controllers/auth.contrpller.js"

const authRouter = express.Router()

authRouter.post("/signup", signUp)
authRouter.post("/signin", Login)
authRouter.get("/logout", LogOut)

export default authRouter