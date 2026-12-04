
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

        const citizens = await prisma.user.findMany({
            select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                createdAt: true,
                _count: {
                    select: { requests: true }
                }
            },
            orderBy: { createdAt: "desc" }
        });

        return NextResponse.json({ citizens });
    } catch (error) {
        console.error("Citizens GET error:", error);
        return NextResponse.json(
            { message: "Failed to fetch citizens" },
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
        const phone = String(body.phone || "").trim();

        if (!Number.isInteger(id) || !name || !email) {
            return NextResponse.json(
                { message: "Please provide valid account details" },
                { status: 400 }
            );
        }

        const existing = await prisma.user.findFirst({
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

        const citizen = await prisma.user.update({
            where: { id },
            data: {
                name,
                email,
                phone: phone || null
            },
            select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                createdAt: true
            }
        });

        return NextResponse.json({
            message: "Citizen account updated successfully",
            citizen
        });
    } catch (error) {
        console.error("Citizens PATCH error:", error);
        return NextResponse.json(
            { message: "Failed to update citizen" },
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

        const citizen = await prisma.user.findUnique({
            where: { id },
            include: {
                _count: {
                    select: { requests: true }
                }
            }
        });

        if (!citizen) {
            return NextResponse.json(
                { message: "Citizen not found" },
                { status: 404 }
            );
        }

        if (confirmationEmail !== citizen.email.toLowerCase()) {
            return NextResponse.json(
                { message: "Email confirmation does not match" },
                { status: 400 }
            );
        }

        if (citizen._count.requests > 0) {
            return NextResponse.json(
                {
                    message:
                        "This citizen has rescue request history. The account cannot be deleted while those records exist."
                },
                { status: 409 }
            );
        }

        await prisma.user.delete({ where: { id } });

        return NextResponse.json({
            message: "Citizen account deleted successfully"
        });
    } catch (error) {
        console.error("Citizens DELETE error:", error);
        return NextResponse.json(
            { message: "Failed to delete citizen" },
            { status: 500 }
        );
    }
}
