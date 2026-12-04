
import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import bcrypt from "bcryptjs";
import { getUser } from "@/middlewares/jwtAuth";

// Verify operator authentication
function authorize(request) {
    const user = getUser(request);

    if (!user || user.role !== "Operator") {
        return null;
    }

    return user;
}

// GET: Fetch all registered operators
export async function GET(request) {
    try {
        const user = authorize(request);

        if (!user) {
            return NextResponse.json(
                { success: false, message: "Unauthorized access" },
                { status: 401 }
            );
        }

        const operators = await prisma.operator.findMany({
            select: {
                id: true,
                name: true,
                email: true,
                contactNumber: true,
                createdAt: true,
            },
            orderBy: {
                createdAt: "desc",
            },
        });

        return NextResponse.json({
            success: true,
            operators,
            currentOperatorId: Number(user.userId),
        });

    } catch (error) {
        console.error("Fetch operators error:", error);

        return NextResponse.json(
            { success: false, message: "Failed to fetch operators" },
            { status: 500 }
        );
    }
}

// PATCH: Update operator details
export async function PATCH(request) {
    try {
        const user = authorize(request);

        if (!user) {
            return NextResponse.json(
                { success: false, message: "Unauthorized access" },
                { status: 401 }
            );
        }

        const { id, name, email, contactNumber, password } =
            await request.json();

        const operatorId = Number(id);

        if (!Number.isInteger(operatorId) || operatorId <= 0) {
            return NextResponse.json(
                { success: false, message: "Invalid operator ID" },
                { status: 400 }
            );
        }

        if (
            typeof name !== "string" ||
            !name.trim() ||
            typeof email !== "string" ||
            !email.trim()
        ) {
            return NextResponse.json(
                { success: false, message: "Name and email are required" },
                { status: 400 }
            );
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingOperator = await prisma.operator.findUnique({
            where: { id: operatorId },
        });

        if (!existingOperator) {
            return NextResponse.json(
                { success: false, message: "Operator not found" },
                { status: 404 }
            );
        }

        const emailOwner = await prisma.operator.findUnique({
            where: { email: normalizedEmail },
        });

        if (emailOwner && emailOwner.id !== operatorId) {
            return NextResponse.json(
                { success: false, message: "This email is already registered" },
                { status: 409 }
            );
        }

        const updateData = {
            name: name.trim(),
            email: normalizedEmail,
            contactNumber:
                typeof contactNumber === "string"
                    ? contactNumber.trim() || null
                    : null,
        };

        // Change password only when a new password is provided
        if (password !== undefined && password !== "") {
            if (typeof password !== "string" || password.length < 8) {
                return NextResponse.json(
                    { success: false, message: "Password must contain at least 8 characters" },
                    { status: 400 }
                );
            }

            updateData.passwordHash = await bcrypt.hash(password, 10);
        }

        const updatedOperator = await prisma.operator.update({
            where: { id: operatorId },
            data: updateData,
            select: {
                id: true,
                name: true,
                email: true,
                contactNumber: true,
                createdAt: true,
            },
        });

        return NextResponse.json({
            success: true,
            message: "Operator updated successfully",
            operator: updatedOperator,
        });

    } catch (error) {
        console.error("Update operator error:", error);

        if (error.code === "P2002") {
            return NextResponse.json(
                { success: false, message: "Email is already in use" },
                { status: 409 }
            );
        }

        return NextResponse.json(
            { success: false, message: "Failed to update operator" },
            { status: 500 }
        );
    }
}

// DELETE: Delete operator with server-side confirmation
export async function DELETE(request) {
    try {
        const user = authorize(request);

        if (!user) {
            return NextResponse.json(
                { success: false, message: "Unauthorized access" },
                { status: 401 }
            );
        }

        const { id, confirmationEmail, confirmationText } =
            await request.json();

        const operatorId = Number(id);

        if (!Number.isInteger(operatorId) || operatorId <= 0) {
            return NextResponse.json(
                { success: false, message: "Invalid operator ID" },
                { status: 400 }
            );
        }

        // Prevent deletion of the currently logged-in operator
        if (operatorId === Number(user.userId)) {
            return NextResponse.json(
                { success: false, message: "You cannot delete your own account" },
                { status: 403 }
            );
        }

        const operator = await prisma.operator.findUnique({
            where: { id: operatorId },
        });

        if (!operator) {
            return NextResponse.json(
                { success: false, message: "Operator not found" },
                { status: 404 }
            );
        }

        // Two server-verified confirmation values
        if (
            typeof confirmationEmail !== "string" ||
            confirmationEmail.trim().toLowerCase() !== operator.email.toLowerCase() ||
            confirmationText !== "DELETE"
        ) {
            return NextResponse.json(
                { success: false, message: "Deletion confirmation failed" },
                { status: 400 }
            );
        }

        // Deployment.assignedById is optional.
        // Prisma's default optional-relation behavior preserves deployments
        // by setting the deleted operator's assignedById to null.
        await prisma.operator.delete({
            where: { id: operatorId },
        });

        return NextResponse.json({
            success: true,
            message: "Operator deleted successfully",
        });

    } catch (error) {
        console.error("Delete operator error:", error);

        return NextResponse.json(
            {
                success: false,
                message: "Failed to delete operator. Check associated records.",
            },
            { status: 500 }
        );
    }
}
