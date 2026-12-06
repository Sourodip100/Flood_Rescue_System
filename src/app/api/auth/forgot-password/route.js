import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { sendPasswordResetOtp } from "@/lib/email";

export async function POST(request) {
    try {
        const { email } = await request.json();

        if (!email || typeof email !== "string") {
            return NextResponse.json(
                { error: "Please enter your email address." },
                { status: 400 }
            );
        }

        const normalizedEmail = email.trim().toLowerCase();

        const user = await prisma.user.findUnique({
            where: { email: normalizedEmail },
        });

        // Return the same response whether the account exists or not.
        const response = NextResponse.json({
            message: "If an account exists with this email, an OTP has been sent.",
        });

        if (!user) {
            return response;
        }

        const otp = crypto.randomInt(100000, 1000000).toString();

        // Hash the OTP before putting it inside the signed JWT.
        const otpHash = crypto
            .createHmac("sha256", process.env.RESET_OTP_SECRET)
            .update(otp)
            .digest("hex");

        const token = jwt.sign(
            {
                userId: user.id,
                otpHash,
                purpose: "password-reset",
            },
            process.env.RESET_OTP_SECRET,
            { expiresIn: "5m" }
        );

        // Send the email before issuing the verification cookie.
        await sendPasswordResetOtp(normalizedEmail, otp);

        response.cookies.set("password_reset", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            path: "/api/auth",
            maxAge: 5 * 60,
        });

        return response;

    } catch (error) {
        console.error("FORGOT PASSWORD ERROR:", error);

        return NextResponse.json(
            { error: "Unable to process your request. Please try again later." },
            { status: 500 }
        );
    }
}
