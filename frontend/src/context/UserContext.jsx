import { useState } from 'react'
import  { createContext } from 'react'
import axios from "axios"
import { useEffect } from 'react'

export const userDataContext = createContext()

function UserContext({children}) {
    const serverUrl = "http://localhost:8000"
    const [userData,setUserData]=useState(null)
      const [frontendImage,setFrontendImage]=useState(null)
       const [backendImage,setBackendImage]=useState(null)
       const [selectedImage,setSelectedImage]=useState(null)

    const handleCurrentUser=async()=>{
        try {
            const result =await axios.get(`${serverUrl}/api/user/current`,{withCredentials:true})
            setUserData(result.data)
            console.log(result.data)
        } catch (error) {
             console.log(error.response?.data)
        }
    }
       useEffect(()=>{
        console.log("UserContext is running")

        handleCurrentUser()
    },[])
 
    const value = {
        serverUrl,
         userData,
    setUserData,
    frontendImage,setFrontendImage,
    backendImage,setBackendImage,
    selectedImage,setSelectedImage
        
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