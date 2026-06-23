"use server";

import { z } from "zod";
import * as bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import prisma from "@/lib/db";
import { encrypt, decrypt } from "@/lib/jwt";

const registerSchema = z.object({
  fullName: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  username: z.string().min(3, "Username must be at least 3 characters").regex(/^[a-zA-Z0-9_]+$/, "Username can only contain letters, numbers, and underscores"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const loginSchema = z.object({
  usernameOrEmail: z.string().min(1, "Email or Username is required"),
  password: z.string().min(1, "Password is required"),
});

export async function register(prevState: any, formData: FormData) {
  const rawFields = Object.fromEntries(formData.entries());
  
  const validated = registerSchema.safeParse(rawFields);
  if (!validated.success) {
    return {
      success: false,
      errors: validated.error.flatten().fieldErrors,
    };
  }

  const { fullName, email, username, password } = validated.data;

  try {
    // Check if user exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: email.toLowerCase() },
          { username: username.toLowerCase() },
        ],
      },
    });

    if (existingUser) {
      const isEmailConflict = existingUser.email === email.toLowerCase();
      return {
        success: false,
        message: isEmailConflict 
          ? "Email is already registered" 
          : "Username is already taken",
      };
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create User & associated Profile
    const newUser = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        username: username.toLowerCase(),
        passwordHash,
        profile: {
          create: {
            fullName,
            travelStyle: "Backpacking",
            budgetRange: "Medium",
            profilePicture: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(fullName)}`,
          },
        },
      },
      include: {
        profile: true,
      },
    });

    // Create JWT
    const token = await encrypt({
      userId: newUser.id,
      email: newUser.email,
      username: newUser.username,
      role: newUser.role,
    });

    // Save token in cookie
    const cookieStore = await cookies();
    cookieStore.set("session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: "/",
    });

    return {
      success: true,
      message: "Registration successful!",
    };
  } catch (error: any) {
    console.error("Register Error:", error);
    return {
      success: false,
      message: "An unexpected error occurred. Please try again.",
    };
  }
}

export async function login(prevState: any, formData: FormData) {
  const rawFields = Object.fromEntries(formData.entries());
  
  const validated = loginSchema.safeParse(rawFields);
  if (!validated.success) {
    return {
      success: false,
      errors: validated.error.flatten().fieldErrors,
    };
  }

  const { usernameOrEmail, password } = validated.data;
  const identifier = usernameOrEmail.toLowerCase();

  try {
    // Find User
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: identifier },
          { username: identifier },
        ],
      },
    });

    if (!user) {
      return {
        success: false,
        message: "Invalid email/username or password",
      };
    }

    if (user.isBanned) {
      return {
        success: false,
        message: "This account has been banned. Please contact support.",
      };
    }

    // Verify Password
    const isPasswordMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordMatch) {
      return {
        success: false,
        message: "Invalid email/username or password",
      };
    }

    // Create JWT
    const token = await encrypt({
      userId: user.id,
      email: user.email,
      username: user.username,
      role: user.role,
    });

    // Save token in cookie
    const cookieStore = await cookies();
    cookieStore.set("session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: "/",
    });

    return {
      success: true,
      message: "Login successful!",
    };
  } catch (error: any) {
    console.error("Login Error:", error);
    return {
      success: false,
      message: "An unexpected error occurred. Please try again.",
    };
  }
}

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.delete("session");
  return { success: true };
}

export async function getCurrentUser() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("session")?.value;
    if (!token) return null;
    
    const payload = await decrypt(token);
    if (!payload) return null;

    // Fetch user details to verify role and status from DB
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        isVerified: true,
        isBanned: true,
        profile: {
          select: {
            fullName: true,
            profilePicture: true,
          }
        }
      }
    });

    if (!user || user.isBanned) {
      return null;
    }

    return user;
  } catch {
    return null;
  }
}
