import React from 'react'
import { Route,Routes } from 'react-router-dom'
import SignIn from './components/SignIn.jsx'
import SignUp from './components/SignUp.jsx'
import Customize from './components/Customize.jsx'

const App = () => {
  return (
 <Routes>
      
      <Route path="/signin" element={<SignIn/>}/>
      <Route path="/signup" element={<SignUp/>}/>
      <Route path="/signup" element={<Customize/>}/>
   </Routes>
  )
}

export default App
