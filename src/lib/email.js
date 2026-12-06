
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_APP_PASSWORD,
    },
});

export async function sendPasswordResetOtp(email, otp) {
    await transporter.sendMail({
        from: `"Flood Rescue System" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: "Password Reset OTP - Flood Rescue System",
        text: `Your password reset OTP is ${otp}. It is valid for 5 minutes. If you did not request this, please ignore this email.`,
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto;">
                <h2>Flood Rescue System</h2>
                <p>You requested to reset your password.</p>
                <p>Your OTP is:</p>
                <h1 style="letter-spacing: 8px;">${otp}</h1>
                <p>This OTP expires in <strong>5 minutes</strong>.</p>
                <p>If you did not request this, please ignore this email.</p>
            </div>
        `,
    });
}
