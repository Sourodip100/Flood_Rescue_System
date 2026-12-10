
import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getUser } from "@/middlewares/jwtAuth";

// PATCH: Mark an Operator notification as read
export async function PATCH(request, { params }) {
    try {
        const user = getUser(request);

        if (!user || user.role !== "Operator") {
            return NextResponse.json(
                { success: false, message: "Unauthorized." },
                { status: 401 }
            );
        }

        const operatorId = Number(user.userId);
        const { id } = await params;
        const notificationId = Number(id);

        if (
            !Number.isInteger(operatorId) ||
            operatorId <= 0 ||
            !Number.isInteger(notificationId) ||
            notificationId <= 0
        ) {
            return NextResponse.json(
                { success: false, message: "Invalid ID." },
                { status: 400 }
            );
        }

        const result = await prisma.notification.updateMany({
            where: {
                id: notificationId,
                operatorId
            },
            data: {
                isRead: true
            }
        });

        if (result.count === 0) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Notification not found."
                },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            message: "Notification marked as read."
        });

    } catch (error) {
        console.error("Operator notification PATCH error:", error);

        return NextResponse.json(
            {
                success: false,
                message: "Failed to update notification."
            },
            { status: 500 }
        );
    }
}

export async function DELETE(request, { params }) {
    try {
        const user = getUser(request);

        if (!user || user.role !== "Operator") {
            return NextResponse.json(
                { success: false, message: "Unauthorized." },
                { status: 401 }
            );
        }

        const operatorId = Number(user.userId);
        const { id } = await params;
        const notificationId = Number(id);

        if (
            !Number.isInteger(operatorId) ||
            operatorId <= 0 ||
            !Number.isInteger(notificationId) ||
            notificationId <= 0
        ) {
            return NextResponse.json(
                { success: false, message: "Invalid ID." },
                { status: 400 }
            );
        }

        const result = await prisma.notification.deleteMany({
            where: {
                id: notificationId,
                operatorId
            }
        });

        if (result.count === 0) {
            return NextResponse.json(
                { success: false, message: "Notification not found." },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            message: "Notification cleared successfully."
        });

    } catch (error) {
        console.error("Operator notification DELETE error:", error);

        return NextResponse.json(
            { success: false, message: "Failed to clear notification." },
            { status: 500 }
        );
    }
}