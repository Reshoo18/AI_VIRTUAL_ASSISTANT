import {v2  as cloudinary} from "cloudinary"

const uploadCloudinary =async ()=>{

    cloudinary.config({
        cloud_name:process.env.CLOUDINARY_NAME,
        api_key:process.env.CLOUDINARY_API_KEY,
        api_secret:CLOUDINARY_API_SECRET
    });
}



