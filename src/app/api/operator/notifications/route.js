import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getUser } from "@/middlewares/jwtAuth";

// GET: Fetch notifications for the logged-in Operator
export async function GET(request) {
    try {
        const user = getUser(request);

        if (!user || user.role !== "Operator") {
            return NextResponse.json(
                { success: false, message: "Unauthorized." },
                { status: 401 }
            );
        }

        const operatorId = Number(user.userId);

        if (!Number.isInteger(operatorId) || operatorId <= 0) {
            return NextResponse.json(
                { success: false, message: "Invalid Operator ID." },
                { status: 401 }
            );
        }

        const notifications = await prisma.notification.findMany({
            where: {
                operatorId
            },
            orderBy: {
                createdAt: "desc"
            },
            take: 50,
            include: {
                request: {
                    select: {
                        id: true,
                        status: true,
                        dispatchFailureReason: true
                    }
                }
            }
        });

        const unreadCount = await prisma.notification.count({
            where: {
                operatorId,
                isRead: false
            }
        });

        return NextResponse.json({
            success: true,
            notifications,
            unreadCount
        });

    } catch (error) {
        console.error("Operator notifications GET error:", error);

        return NextResponse.json(
            {
                success: false,
                message: "Failed to fetch notifications."
            },
            { status: 500 }
        );
    }
}
