import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import User from "../models/user.model";
import dotenv from "dotenv";
import { createHash, randomBytes } from "crypto";
import { sendPasswordResetEmail } from "../email.service";

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || "hrcompetition_secret_key";

const passwordResetMessage =
  "If an account exists for that email, a password reset link will be sent.";

export const requestPasswordReset = async (req: Request, res: Response) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    if (!email) {
      res.status(400).json({ success: false, message: "Enter your email address." });
      return;
    }

    const user = await User.findOne({ email }).select("+passwordResetRequestedAt");
    if (!user) {
      res.status(200).json({ success: true, message: passwordResetMessage });
      return;
    }

    const now = new Date();
    const lastRequest = user.passwordResetRequestedAt?.getTime() || 0;
    if (now.getTime() - lastRequest < 60_000) {
      res.status(200).json({ success: true, message: passwordResetMessage });
      return;
    }

    const rawToken = randomBytes(32).toString("hex");
    user.passwordResetToken = createHash("sha256").update(rawToken).digest("hex");
    user.passwordResetExpires = new Date(now.getTime() + 15 * 60_000);
    user.passwordResetRequestedAt = now;
    await user.save();

    const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/+$/, "");
    const resetUrl = `${frontendUrl}/reset-password?token=${rawToken}`;

    try {
      await sendPasswordResetEmail(email, resetUrl);
    } catch (emailError) {
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;
      await user.save();
      console.error("Password reset email could not be sent:", emailError);
    }

    res.status(200).json({ success: true, message: passwordResetMessage });
  } catch (error) {
    console.error("Password reset request failed:", error);
    res.status(500).json({ success: false, message: "Could not process the reset request. Please try again." });
  }
};

export const resetPassword = async (req: Request, res: Response) => {
  try {
    const token = String(req.body.token || "");
    const password = String(req.body.password || "");

    if (!token || password.length < 8) {
      res.status(400).json({ success: false, message: "Use a valid reset link and a password of at least 8 characters." });
      return;
    }

    const hashedToken = createHash("sha256").update(token).digest("hex");
    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: new Date() },
    }).select("+passwordResetToken +passwordResetExpires");

    if (!user) {
      res.status(400).json({ success: false, message: "This reset link is invalid or expired. Request a new one." });
      return;
    }

    user.password = password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    res.status(200).json({ success: true, message: "Password reset successfully. You can now sign in." });
  } catch (error) {
    console.error("Password reset failed:", error);
    res.status(500).json({ success: false, message: "Could not reset the password. Please request a new link." });
  }
};

// Register (for applicants only)
export const register = async (req: Request, res: Response) => {
  try {
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password) {
      res
        .status(400)
        .json({ success: false, message: "Please fill all required fields!" });
      return;
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      res.status(400).json({
        success: false,
        message: "An account with this email already exists!",
      });
      return;
    }

    // Always register as applicant
    const user = new User({ name, email, password, phone, role: "applicant" });
    await user.save();

    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, {
      expiresIn: "7d",
    });

    res.status(201).json({
      success: true,
      message: "Account created successfully!",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Registration failed", error });
  }
};

// Login (for both applicants and HR)
export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res
        .status(400)
        .json({ success: false, message: "Please fill all fields!" });
      return;
    }

    // Normalize email on login so capitalization or surrounding spaces do not
    // prevent a valid account from being found.
    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      res
        .status(401)
        .json({ success: false, message: "Invalid email or password!" });
      return;
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      res
        .status(401)
        .json({ success: false, message: "Invalid email or password!" });
      return;
    }

    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, {
      expiresIn: "7d",
    });

    res.status(200).json({
      success: true,
      message: "Login successful!",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Login failed", error });
  }
};

// Get current user
export const getMe = async (req: Request, res: Response) => {
  try {
    const user = await User.findById((req as any).userId);
    if (!user) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }
    res.status(200).json({
      success: true,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Failed to get user", error });
  }
};

// Accept invite and set password
export const acceptInvite = async (req: Request, res: Response) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) {
      res.status(400).json({ success: false, message: "Token and password are required" });
      return;
    }

    // Verify the token
    let payload: any;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET || "secret");
    } catch {
      res.status(400).json({ success: false, message: "Invalid or expired invite link" });
      return;
    }

    const { email, name, role } = payload;

    // Check if user already exists
    const existing = await User.findOne({ email });
    if (existing) {
      res.status(400).json({ success: false, message: "Account already activated. Please login." });
      return;
    }

    // Hash password and create user
    const bcrypt = await import("bcryptjs");
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      name,
      email,
      password: hashedPassword,
      role,
      isActive: true,
    });

    await user.save();

    res.status(201).json({ success: true, message: "Account activated successfully! You can now login." });
  } catch (error: any) {
    res.status(500).json({ success: false, message: "Failed to activate account", error: error.message });
  }
};
