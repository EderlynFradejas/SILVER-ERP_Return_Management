import express from "express";
import returnRoutes from "./returnRoutes.js";
import { requireLogin } from "../middleware/rolemiddleware.js";

import {
    loginPage,
    registerPage,
    forgotPasswordPage,
    dashboardPage,
    loginUser,
    registerUser,
    logoutUser
} from "../controllers/authController.js";

const router = express.Router();

router.get("/", (req, res) => {
    res.redirect("/login");
});

router.get("/login", loginPage);
router.post("/login", loginUser);
router.get("/register", registerPage);
router.post("/register", registerUser);
router.get("/forgot-password", forgotPasswordPage);
router.get("/logout", logoutUser);

router.get("/dashboard", requireLogin, dashboardPage);

router.use("/returns", requireLogin, returnRoutes);

export default router;