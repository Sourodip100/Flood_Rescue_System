
import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getUser } from "@/middlewares/jwtAuth";

function authorize(request) {
    const user = getUser(request);
    return user?.role === "Operator" ? user : null;
}

export async function GET(request) {
    try {
        if (!authorize(request)) {
            return NextResponse.json(
                { message: "Unauthorized" },
                { status: 401 }
            );
        }

        const rescuers = await prisma.rescuer.findMany({
            select: {
                id: true,
                name: true,
                email: true,
                contactNumber: true,
                membersCount: true,
                boatCapacity: true,
                status: true,
                createdAt: true,
                _count: {
                    select: {
                        assignedRequests: true,
                        deployments: true
                    }
                }
            },
            orderBy: { createdAt: "desc" }
        });

        return NextResponse.json({ rescuers });
    } catch (error) {
        console.error("Rescuers GET error:", error);
        return NextResponse.json(
            { message: "Failed to fetch rescue teams" },
            { status: 500 }
        );
    }
}

export async function PATCH(request) {
    try {
        if (!authorize(request)) {
            return NextResponse.json(
                { message: "Unauthorized" },
                { status: 401 }
            );
        }

        const body = await request.json();
        const id = Number(body.id);
        const name = String(body.name || "").trim();
        const email = String(body.email || "").trim().toLowerCase();
        const contactNumber = String(body.contactNumber || "").trim();
        const membersCount = Number(body.membersCount);
        const boatCapacity = Number(body.boatCapacity);

        if (
            !Number.isInteger(id) ||
            !name ||
            !email ||
            !contactNumber ||
            !Number.isInteger(membersCount) ||
            membersCount < 1 ||
            !Number.isInteger(boatCapacity) ||
            boatCapacity < 0
        ) {
            return NextResponse.json(
                { message: "Please provide valid account details" },
                { status: 400 }
            );
        }

        const existing = await prisma.rescuer.findFirst({
            where: {
                email,
                NOT: { id }
            }
        });

        if (existing) {
            return NextResponse.json(
                { message: "This email is already registered" },
                { status: 409 }
            );
        }

        const rescuer = await prisma.rescuer.update({
            where: { id },
            data: {
                name,
                email,
                contactNumber,
                membersCount,
                boatCapacity
            },
            select: {
                id: true,
                name: true,
                email: true,
                contactNumber: true,
                membersCount: true,
                boatCapacity: true,
                status: true,
                createdAt: true
            }
        });

        return NextResponse.json({
            message: "Rescue team updated successfully",
            rescuer
        });
    } catch (error) {
        console.error("Rescuers PATCH error:", error);
        return NextResponse.json(
            { message: "Failed to update rescue team" },
            { status: 500 }
        );
    }
}

export async function DELETE(request) {
    try {
        if (!authorize(request)) {
            return NextResponse.json(
                { message: "Unauthorized" },
                { status: 401 }
            );
        }

        const body = await request.json();
        const id = Number(body.id);
        const confirmationEmail = String(
            body.confirmationEmail || ""
        ).trim().toLowerCase();
        const confirmationText = String(
            body.confirmationText || ""
        ).trim();

        if (
            !Number.isInteger(id) ||
            confirmationText !== "DELETE"
        ) {
            return NextResponse.json(
                { message: "Deletion confirmation is invalid" },
                { status: 400 }
            );
        }

        const rescuer = await prisma.rescuer.findUnique({
            where: { id },
            include: {
                _count: {
                    select: {
                        assignedRequests: true,
                        deployments: true
                    }
                }
            }
        });

        if (!rescuer) {
            return NextResponse.json(
                { message: "Rescue team not found" },
                { status: 404 }
            );
        }

        if (confirmationEmail !== rescuer.email.toLowerCase()) {
            return NextResponse.json(
                { message: "Email confirmation does not match" },
                { status: 400 }
            );
        }

        if (
            rescuer._count.assignedRequests > 0 ||
            rescuer._count.deployments > 0
        ) {
            return NextResponse.json(
                {
                    message:
                        "This team has rescue request or deployment history. Reassign or resolve those records before deleting this account."
                },
                { status: 409 }
            );
        }

        await prisma.rescuer.delete({ where: { id } });

        return NextResponse.json({
            message: "Rescue team deleted successfully"
        });
    } catch (error) {
        console.error("Rescuers DELETE error:", error);
        return NextResponse.json(
            { message: "Failed to delete rescue team" },
            { status: 500 }
        );
    }
}
