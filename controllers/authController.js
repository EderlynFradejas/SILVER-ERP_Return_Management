
      /*
    MIT License
    
    Copyright (c) 2025 Christian I. Cabrera || XianFire Framework
    Mindoro State University - Philippines

    Permission is hereby granted, free of charge, to any person obtaining a copy
    of this software and associated documentation files (the "Software"), to deal
    in the Software without restriction, including without limitation the rights
    to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
    copies of the Software, and to permit persons to whom the Software is
    furnished to do so, subject to the following conditions:

    The above copyright notice and this permission notice shall be included in all
    copies or substantial portions of the Software.

    THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
    IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
    FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
    AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
    LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
    OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
    SOFTWARE.
    */
    


import bcrypt from "bcrypt";
import { User, sequelize } from "../models/userModel.js";
import "../models/returnModels.js";

await sequelize.sync();

export const loginPage = (req, res) => {
    if (req.session.userId) return res.redirect("/dashboard");
    res.render("login", { title: "Login" });
};

export const registerPage = (req, res) => {
    res.render("register", { title: "Register" });
};

export const forgotPasswordPage = (req, res) => {
    res.render("forgotpassword", { title: "Forgot Password" });
};

export const dashboardPage = (req, res) => {
    res.render("dashboard", { title: "SILVER-ERP", username: req.session.userName });
};

export const loginUser = async (req, res) => {
    try {
        const email = String(req.body.email || "").trim().toLowerCase();
        const { password } = req.body;

        const user = await User.findOne({ where: { email } });
        const match = user ? await bcrypt.compare(password || "", user.password) : false;

        if (!user || !match) {
            req.flash("error_msg", "Incorrect email or password.");
            return res.redirect("/login");
        }

        req.session.userId = user.id;
        req.session.userName = user.name;
        req.session.role = "staff";

        res.redirect("/dashboard");
    } catch (error) {
        console.error("Login Error:", error);
        req.flash("error_msg", "Unable to login.");
        res.redirect("/login");
    }
};

export const registerUser = async (req, res) => {
    try {
        const name = String(req.body.name || "").trim();
        const email = String(req.body.email || "").trim().toLowerCase();
        const { password } = req.body;

        if (!name || !email || !password) {
            req.flash("error_msg", "Please complete all required fields.");
            return res.redirect("/register");
        }

        if (await User.findOne({ where: { email } })) {
            req.flash("error_msg", "Email is already registered.");
            return res.redirect("/register");
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({ name, email, password: hashedPassword, role: "staff" });

        req.session.userId = user.id;
        req.session.userName = user.name;
        req.session.role = "staff";

        res.redirect("/dashboard");
    } catch (error) {
        console.error("Register Error:", error);
        req.flash("error_msg", "Unable to register user.");
        res.redirect("/register");
    }
};

export const logoutUser = (req, res) => {
    req.session.destroy(() => res.redirect("/login"));
};