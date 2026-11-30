import { Type } from "lucide-react";
import { Timestamp } from "mongodb";
import mongoose,{Schema} from "mongoose";

const subscriptionSchema =new Schema({
 subscriber:{
    type:Schema.Types.ObjectId,
    ref:"User"
 },
 chennel:{
    type:Schema.Types.ObjectId,
    ref:"User"
 }
},{timestamps:true})



export const subscription = mongoose.model("subscription",subscriptionSchema)