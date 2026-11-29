import { Apierror } from "../utils/Apierror.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import jwt from "jsonwebtoken";
import { User } from "../models/user.model.js";


export const veryfyJWT= asyncHandler(async(req, res, next)=>{
   
  try {
      const token =  req.cookies?.accessToken || req.header 
      ("Authorization")?.replace("Bearer","")
  
      if(!token){
          throw new Apierror(400,"Unauthorized reqest")
  
      }
      const decodedToken =jwt.veryfy(token,process.env.ACCESS_TOKEN_SECRET)
  
      const user =await User.findById(decodedToken?._id).select("-pasword  -refreshToken")
  
      if(! user){
  
          throw new Apierror(401,"invalid AccessToken")
      }
      req.user =user;
      next()
  } catch (error) {
    throw new Apierror(401, error?.massage ||"invalid access token")
    
  }
})

export default veryfyJWT;