
import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getUser } from "@/middlewares/jwtAuth";

export async function GET(request) {
    try {
        const user = getUser(request);

        if (!user) {
            return NextResponse.json(
                { error: "Unauthorized. Please login." },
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

        if (!Number.isInteger(rescuerId)) {
            return NextResponse.json(
                { error: "Invalid user." },
                { status: 401 }
            );
        }

        const [notifications, unreadCount] = await Promise.all([
            prisma.notification.findMany({
                where: { rescuerId },
                orderBy: { createdAt: "desc" },
                take: 30
            }),

            prisma.notification.count({
                where: {
                    rescuerId,
                    isRead: false
                }
            })
        ]);

        return NextResponse.json({
            notifications,
            unreadCount
        });

    } catch (error) {
        console.error("FETCH NOTIFICATIONS ERROR:", error);

        return NextResponse.json(
            { error: "Failed to fetch notifications." },
            { status: 500 }
        );
    }
}
