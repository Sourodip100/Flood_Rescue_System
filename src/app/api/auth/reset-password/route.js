import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import bcrypt from "bcryptjs";

export async function POST(request) {
    try {
        const { otp, newPassword } = await request.json();

        if (!otp || !newPassword) {
            return NextResponse.json(
                { error: "OTP and new password are required." },
                { status: 400 }
            );
        }

        if (!/^\d{6}$/.test(otp)) {
            return NextResponse.json(
                { error: "Please enter a valid 6-digit OTP." },
                { status: 400 }
            );
        }

        if (typeof newPassword !== "string" || newPassword.length < 8) {
            return NextResponse.json(
                { error: "Password must contain at least 8 characters." },
                { status: 400 }
            );
        }

        const token = request.cookies.get("password_reset")?.value;

        if (!token) {
            return NextResponse.json(
                { error: "OTP expired or invalid. Please request a new OTP." },
                { status: 401 }
            );
        }

        let decoded;

        try {
            decoded = jwt.verify(token, process.env.RESET_OTP_SECRET);
        } catch {
            const response = NextResponse.json(
                { error: "OTP expired or invalid. Please request a new OTP." },
                { status: 401 }
            );

            response.cookies.delete("password_reset");
            return response;
        }

        if (
            decoded.purpose !== "password-reset" ||
            !decoded.userId ||
            !decoded.otpHash
        ) {
            const response = NextResponse.json(
                { error: "Invalid password reset session." },
                { status: 401 }
            );

            response.cookies.delete("password_reset");
            return response;
        }

        const submittedOtpHash = crypto
            .createHmac("sha256", process.env.RESET_OTP_SECRET)
            .update(otp)
            .digest("hex");

        const expectedHash = Buffer.from(decoded.otpHash, "hex");
        const actualHash = Buffer.from(submittedOtpHash, "hex");

        if (
            expectedHash.length !== actualHash.length ||
            !crypto.timingSafeEqual(expectedHash, actualHash)
        ) {
            return NextResponse.json(
                { error: "Incorrect OTP. Please try again." },
                { status: 400 }
            );
        }

        const passwordHash = await bcrypt.hash(newPassword, 10);

        const user = await prisma.user.update({
            where: { id: Number(decoded.userId) },
            data: { passwordHash },
        });

        const response = NextResponse.json({
            message: "Password reset successful. You can now log in.",
        });

        // Clear the OTP cookie after successful password reset.
        response.cookies.set("password_reset", "", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            path: "/api/auth",
            maxAge: 0,
        });

        return response;

    } catch (error) {
        console.error("RESET PASSWORD ERROR:", error);

        return NextResponse.json(
            { error: "Unable to reset password. Please try again." },
            { status: 500 }
        );
    }
}
