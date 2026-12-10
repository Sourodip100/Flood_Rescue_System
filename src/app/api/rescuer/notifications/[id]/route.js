
import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getUser } from "@/middlewares/jwtAuth";

export async function PATCH(request, { params }) {
    try {
        const user = getUser(request);

        if (!user) {
            return NextResponse.json(
                { error: "Unauthorized." },
                { status: 401 }
            );
        }

        if (user.role !== "Rescuer") {
            return NextResponse.json(
                { error: "Access denied." },
                { status: 403 }
            );
        }

        const rescuerId = Number(user.userId);
        const { id } = await params;
        const notificationId = Number(id);

        if (
            !Number.isInteger(rescuerId) ||
            !Number.isInteger(notificationId) ||
            notificationId <= 0
        ) {
            return NextResponse.json(
                { error: "Invalid ID." },
                { status: 400 }
            );
        }

        const updated = await prisma.notification.updateMany({
            where: {
                id: notificationId,
                rescuerId
            },
            data: {
                isRead: true
            }
        });

        if (updated.count === 0) {
            return NextResponse.json(
                { error: "Notification not found." },
                { status: 404 }
            );
        }

        return NextResponse.json({
            message: "Notification marked as read."
        });

    } catch (error) {
        console.error("MARK NOTIFICATION ERROR:", error);

        return NextResponse.json(
            { error: "Failed to update notification." },
            { status: 500 }
        );
    }
}


export async function DELETE(request, { params }) {
    try {
        const user = getUser(request);

        if (!user || user.role !== "Rescuer") {
            return NextResponse.json(
                { success: false, message: "Unauthorized." },
                { status: 401 }
            );
        }

        const rescuerId = Number(user.userId);
        const { id } = await params;
        const notificationId = Number(id);

        if (
            !Number.isInteger(rescuerId) ||
            rescuerId <= 0 ||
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
                rescuerId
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
        console.error("Rescuer notification DELETE error:", error);

        return NextResponse.json(
            { success: false, message: "Failed to clear notification." },
            { status: 500 }
        );
    }
}