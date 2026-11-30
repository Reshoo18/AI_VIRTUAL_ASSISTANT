import { useState } from 'react'
import  { createContext } from 'react'
import axios from "axios"

export const userDataContext = createContext()

function UserContext({children}) {
    const serverUrl = "http://localhost:8000"
    const [userData,setUserData]=useState(null)

    const handleCurrentUser=async()=>{
        try {
            const result =await axios.get(`${serverUrl}/api/user/current`)
        } catch (error) {
            
        }
    }
    const value = {
        serverUrl
    }

    return (
        <div>
            <userDataContext.Provider value={value}>
                {children}
            </userDataContext.Provider>
        </div>
    )
}

export default UserContext