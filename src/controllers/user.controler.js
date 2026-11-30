import {asyncHandler} from "../utils/asyncHandler.js";
import {Apierror} from "../utils/Apierror.js"
import{User} from "../models/user.model.js"
import{uploadOnCloudinary} from "../utils/cloudinary.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import jwt from "jsonwebtoken"
import { use } from "react";
import { Aperture } from "lucide-react";
import { subscription } from "../models/subscription.model.js";

const generateAccessAndRefreshToken =async (userId)=>
{
    try {
        const user= await User.findById(userId)
        const accessToken =user.generateAccessToken()
        const refresToken= user.generateRefreshToken()
        user.refresToken=refresToken
        await user.save({validateBrforeSave:false})
        return {accessToken,refresToken}
    } catch (error) {
       throw new Apierror(500,"something went wrong") 
    }
}


const registerUser =asyncHandler(async (req ,res)=>{
    //  res.status(200).json({
    //     massage :"ok"
    // })

    console.log("FILES:", req.files);
    console.log("BODY:", req.body);

    const {fullName,email,username,password} =req.body
    console.log('email:',email);


    // if(fullName===""){
    //     throw new Apierror(400,"fullname is required")

    // }

    if([fullName,email,username,password].some((field)=>field?.trim()==="")
    ){
    throw new Apierror(400,"All field are required")
}

    const existedUser=await User.findOne({
        $or:[{username},{email}]
    })
    if (existedUser){
        throw new Apierror(409,"user with email or useranme already exist")
    }

    const avatarLocalPath = req.files?.avatar?.[0]?.path;

    console.log("Avatar Path:", avatarLocalPath);

    if (!avatarLocalPath) {
    throw new ApiError(400, "Avatar is required");
    }

   let coverImageLocalPath;

if (req.files?.coverImage?.length > 0) {
    coverImageLocalPath = req.files.coverImage[0].path;
}

  
const avatar = await uploadOnCloudinary(avatarLocalPath);
   
     if (!avatar) {
    throw new Apierror(400, "Avatar upload failed");
}
let coverImage;

if (coverImageLocalPath) {
    coverImage = await uploadOnCloudinary(coverImageLocalPath);
}

await User.create({
    fullName,
    avatar: avatar.url,
    coverImage: coverImage?.url || "",
    email,
    password,
    username: username.toLowerCase()
});
     const createdUser = await User.findById(user._id).select(
        "-password -refreshToken"
     )
     if(!createdUser){
        throw new Apierror(500,"user not created")

     }
     return res.status(200).json(
        new ApiResponse (200,  "user registered successfully")
     )
});

const loginuser =asyncHandler (async (req,res)=>{
    const {email,username,password} =req.body

    if(!(username || email)){
        throw new Apierror (400,"username or pasword is required")
    }
    const user = await User.findOne({ 
        $or: [{username },{email}]
     })
     if(!user){
        throw new Apierror(400,"user doses not exist")

     }

     const ispasswordvalid = await user.isPasswordCorrect(password)
     
     if(!ispasswordvalid){
        throw new Apierror(400,"enter valid password")
     }

     const {accessToken,refresToken}= await generateAccessAndRefreshToken(user._id)
      
     const loggedInUser = await user.findById(user._id).select("-password -refreshToken")

     const options ={
        httpOnly:true,
        secure:true
     }

     return res
     .status(200)
     .cookie("accessToken", accessToken,options)
     .cookie("refreshToken",refresToken,options)
     .json(
        new ApiResponse(

            200,{
                user : loggedInUser,accessToken,refresToken
            },
            "user logged In successfully"
        )
     )

})

const logOutUser= asyncHandler(async(req,res)=>

{
  await User.findByIdAndUpdate(
    req.user._id,{
        $set:{
            refreshToken:undefined
        }
    },
    {
        new :true
    }
)
    const options ={
        httpOnly:true,
        secure:true
     }
     return res 
     .status(200)
     .clearCookie("accessToken",options)
     .json(new ApiResponse(200,{},"user logged out"))


})

const refreshAccessToken = asyncHandler(async (req,res)=>{
    const incomingRefreshToken = req.cookies.refresToken || req.body.refresToken
    if(incomingRefreshToken) {
        throw new Apierror (401 ,"unauthorized request")
    }

   try {
      const decodedToken=jwt.verify(
         incomingRefreshToken,
         process.env.REFRESH_TOKEN_SECRET
     )
 
     const user = await User.findById(decodedToken?._id)
     if(!user){
         throw new Apierror ( 401,"invalid refresh token")
     }
     if (!incomingRefreshToken !== user?.refreshToken){
         throw new Apierror(401,"refresh token is expired or used")
 
     }
     const options={
         httpOnly:true,
         secure:true
     }
     const {accessToken,NewrefresToken}= await generateAccessAndRefreshToken(user._id)
     return res
     .status (200)
     .cookie("accessToken" ,accessToken,options)
     .cookie("refreshToken",NewrefresToken,options)
     .json(
         new ApiResponse(
            200,
            {accessToken,NewrefresToken},
            "access token refreshed" 
         )
     )
   } catch (error) {
    throw new Apierror(401,error?.massage)||"invalid refresh token"
    
   }
}
)

const changeCurrentpassword=asyncHandler(async(req,res)=>{
    const {oldPassword,newPassword}=req.body
    const user = await User.findById(req.user?._id)
    const ispasswordCorrect=user.isPasswordCorrect(oldPassword)

    if(!ispasswordCorrect){
        throw new Apierror(400,"invalid oldpassword ")

    }

    user.password = newPassword
    await user.save ({validateBrforeSave:false})
    return res
    .status(200)
    .json(
        new Apierror(200,{},"password is changed")
    )
})

    const getCurrentUser = asyncHandler(async(req,res)=>{
        return res
        .status(200)
        .json(new ApiResponse(200, req.user ,"current user fetched successfully")
        )
        
})

const updateAccountDetailed = asyncHandler(async(req,res)=>{
    const {fullName,email}=req.body

    if((!fullName||!email)){
        throw new Apierror(400,"its all required")

    }
    const user = await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set:{
                fullName,
                email:email
            }
        },
        {new : true}
    ).select("-password")

    return res 
    .status(200)
    .json(
        new Apierror(400, user,"user updated")
    )
})

const updatedUserAvatar=asyncHandler(async(req,res)=>{
    const avatarLocalPath=req.file?.path
    if (!avatarLocalPath) {
        throw new Apierror(400,"Avatar file is missing")
        
    }
    const avatar =await uploadOnCloudinary(avatarLocalPath)
    if(!avatar.url){
        throw new Apierror(400,"Erroe while uploading on avatar")
    }
    const user=await User.findByIdAndUpdate(req.user?._id,
    {
        $set:{
                avatar:avatar.url
        }
    },
    {new: true}
    ).select("-password")
     return res
    .status(200)
    .json(
        new Apierror(200,user,"Avatar  Updated successfully")
    )
})

const updatedUserCoverImage=asyncHandler(async(req,res)=>{
    const coverImageLocalPath=req.file?.path
    if (!coverImageLocalPath) {
        throw new Apierror(400,"coverImage file is missing")
        
    }
    const coverImage =await uploadOnCloudinary(coverImageLocalPath)
    if(!coverImage.url){
        throw new Apierror(400,"Erroe while uploading on avatar")
    }
     const user=await User.findByIdAndUpdate(req.user?._id,
    {
        $set:{
                coverImage:coverImage.url
        }
    },
    {new: true}
    ).select("-password")

    return res
    .status(200)
    .json(
        new Apierror(200,user,"cover Image Updated successfully")
    );

})
 const getChannelProfile=asyncHandler(async(req,res)=>{
    const {username}=req.params
    if(!username?.trim()){
        throw new Apierror(400, "username is missing")
    }
    const channel = await User.aggregate([
        { 
            $match:{
                username:username?.toLowerCase()
            }
        },
        {
            $lookup:{
                from:"subscriptions",
                localField:"_id",
                foreignField:"chennel",
                as:"subscribers"

            }
        },
        {
            $lookup:{
                from:"subscriptions",
                localField:"_id",
                foreignField:"subscriber",
                as:"subscriberdTo"
            }
        },
        {
            $addFields:{
                subscribersCount:{
                    $size:"$subscriber"

                },
                channelsSubscriberedTo:{
                    $size:"subscriberdTo"

                },
                isSubscribed:{
                    $cond:{
                        if:{$in :[req.user?._id,"$subscriber.subscriber"]},
                        then:true,
                        else:false
                    }
                }
            }
        },     
        {
            $project:{
                fullName:1,
                username:1,
                subsubscribersCount:1,
                channelsSubscriberedTo:1,
                isSubscribed:1,
                avatar:1,
                coverImage:1,
                email:1

            }
        }
    ])
    if(!channel?.length){
        throw new Apierror(404,"channel dose not exists")
    }
    return res 
    .status(200)
    .json(
        new ApiResponse(200,channel[0],"user channel fetchedd successfully")
    )
 })



export {
    registerUser,
    loginuser,
    logOutUser,
    refreshAccessToken,
    changeCurrentpassword,
    getCurrentUser,
    updateAccountDetailed,
    updatedUserAvatar,
    updatedUserCoverImage,
    getChannelProfile

}
