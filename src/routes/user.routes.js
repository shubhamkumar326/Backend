import {Router } from "express";
import {loginuser, registerUser,logOutUser, refreshAccessToken} from "../controllers/user.controler.js"

import { upload} from "../middlewares/multer.js"
import { veryfyJWT } from"../middlewares/auth.js"

const router =Router()

router.route("/register").post(
    upload.fields([
       {
        name: "avatar",
        maxCount:1

       },
       {
        name:"coverImage",
        maxCount:1,
       } ,
    ]),
    registerUser
)

router.route("/login").post(loginuser)

router.route("/logout").post(veryfyJWT,logOutUser)
router.route("/refresh-token").post(refreshAccessToken)




export default router