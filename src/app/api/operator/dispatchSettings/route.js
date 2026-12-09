
import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getUser } from "@/middlewares/jwtAuth";

// Check whether the logged-in user is an Operator
function isOperator(request) {
    const user = getUser(request);

    if (!user || user.role !== "Operator") {
        return null;
    }

    return user;
}

// GET: Fetch current dispatch mode
export async function GET(request) {
    try {
        const user = isOperator(request);

        if (!user) {
            return NextResponse.json(
                { success: false, message: "Unauthorized" },
                { status: 401 }
            );
        }

        // Create the default setting if it doesn't exist
        const setting = await prisma.dispatchSetting.upsert({
            where: { id: 1 },
            update: {},
            create: {
                id: 1,
                autoAssignEnabled: true
            }
        });

        return NextResponse.json({
            success: true,
            autoAssignEnabled: setting.autoAssignEnabled
        });

    } catch (error) {
        console.error("GET Dispatch Settings Error:", error);

        return NextResponse.json(
            { success: false, message: "Failed to fetch dispatch settings" },
            { status: 500 }
        );
    }
}

// PATCH: Change automatic dispatch mode
export async function PATCH(request) {
    try {
        const user = isOperator(request);

        if (!user) {
            return NextResponse.json(
                { success: false, message: "Unauthorized" },
                { status: 401 }
            );
        }

        const { autoAssignEnabled } = await request.json();

        if (typeof autoAssignEnabled !== "boolean") {
            return NextResponse.json(
                {
                    success: false,
                    message: "autoAssignEnabled must be a boolean"
                },
                { status: 400 }
            );
        }

        // Use a transaction so dispatch mode changes are synchronized
        // with the AWS callback API (we will update that API later).
        const setting = await prisma.$transaction(async (tx) => {

            // Ensure the setting record exists
            await tx.dispatchSetting.upsert({
                where: { id: 1 },
                update: {},
                create: {
                    id: 1,
                    autoAssignEnabled: true
                }
            });

            // Lock the settings row until this transaction finishes
            await tx.$queryRaw`
                SELECT "id"
                FROM "DispatchSetting"
                WHERE "id" = 1
                FOR UPDATE
            `;

            // Update the dispatch mode
            return await tx.dispatchSetting.update({
                where: { id: 1 },
                data: { autoAssignEnabled }
            });
        });

        return NextResponse.json({
            success: true,
            message: autoAssignEnabled
                ? "Automatic dispatch enabled"
                : "Automatic dispatch paused",
            autoAssignEnabled: setting.autoAssignEnabled
        });

    } catch (error) {
        console.error("PATCH Dispatch Settings Error:", error);

        return NextResponse.json(
            { success: false, message: "Failed to update dispatch settings" },
            { status: 500 }
        );
    }
}
