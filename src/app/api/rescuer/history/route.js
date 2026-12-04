
import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getUser } from "@/middlewares/jwtAuth";

export async function GET(request) {
    try {
        const user = getUser(request);

        if (!user) {
            return NextResponse.json(
                { success: false, message: "Unauthorized" },
                { status: 401 }
            );
        }

        if (user.role !== "Rescuer") {
            return NextResponse.json(
                {
                    success: false,
                    message: "Only rescuers can view rescue history"
                },
                { status: 403 }
            );
        }

        const rescuerId = Number(user.userId);

        if (!Number.isInteger(rescuerId) || rescuerId <= 0) {
            return NextResponse.json(
                { success: false, message: "Invalid rescuer account" },
                { status: 401 }
            );
        }

        const history = await prisma.deployment.findMany({
            where: {
                rescuerId,
                completedAt: {
                    not: null
                }
            },
            include: {
                request: true
            },
            orderBy: {
                completedAt: "desc"
            }
        });

        return NextResponse.json({
            success: true,
            history
        });
    } catch (error) {
        console.error("FETCH RESCUE HISTORY ERROR:", error);

        return NextResponse.json(
            {
                success: false,
                message: "Failed to fetch rescue history"
            },
            { status: 500 }
        );
    }
}
