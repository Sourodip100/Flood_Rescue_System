
import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getUser } from "@/middlewares/jwtAuth";

const models = {
    Citizen: prisma.user,
    Rescuer: prisma.rescuer,
    Operator: prisma.operator
};

const phoneFields = {
    Citizen: "phone",
    Rescuer: "contactNumber",
    Operator: "contactNumber"
};

export async function GET(request) {
    try {
        const auth = getUser(request);

        if (!auth || !models[auth.role]) {
            return NextResponse.json(
                { error: "Unauthorized" },
                { status: 401 }
            );
        }

        const account = await models[auth.role].findUnique({
            where: { id: Number(auth.userId) }
        });

        if (!account) {
            return NextResponse.json(
                { error: "Account not found" },
                { status: 404 }
            );
        }

        return NextResponse.json({
            profile: {
                id: account.id,
                name: account.name,
                email: account.email,
                phone: account[phoneFields[auth.role]] || "",
                role: auth.role,
                createdAt: account.createdAt,

                ...(auth.role === "Rescuer" && {
                    membersCount: account.membersCount,
                    status: account.status,
                    boatCapacity: account.boatCapacity,
                    resources: account.resources,
                    latitude: account.latitude,
                    longitude: account.longitude
                })
            }
        });

    } catch (error) {
        console.error("PROFILE GET ERROR:", error);

        return NextResponse.json(
            { error: "Unable to fetch profile" },
            { status: 500 }
        );
    }
}

export async function PATCH(request) {
    try {
        // 1. Authenticate user
        const auth = getUser(request);

        if (!auth || !models[auth.role]) {
            return NextResponse.json(
                { error: "Unauthorized" },
                { status: 401 }
            );
        }

        const accountId = Number(auth.userId);

        // 2. Get updated profile details
        const { name, email, phone } = await request.json();

        const cleanName = String(name || "").trim();
        const cleanEmail = String(email || "").trim().toLowerCase();
        const cleanPhone = String(phone || "").trim();

        // 3. Validate input
        if (!cleanName || !cleanEmail) {
            return NextResponse.json(
                {
                    error: "Name and email are required.",
                    errors: {
                        ...(!cleanName && {
                            name: "Name is required."
                        }),
                        ...(!cleanEmail && {
                            email: "Email is required."
                        })
                    }
                },
                { status: 400 }
            );
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return NextResponse.json(
                {
                    error: "Please enter a valid email address.",
                    errors: {
                        email: "Please enter a valid email address."
                    }
                },
                { status: 400 }
            );
        }

        if (auth.role === "Rescuer" && !cleanPhone) {
            return NextResponse.json(
                {
                    error: "Phone number is required.",
                    errors: {
                        phone: "Phone number is required."
                    }
                },
                { status: 400 }
            );
        }

        // 4. Check whether the current account exists
        const currentAccount = await models[auth.role].findUnique({
            where: { id: accountId }
        });

        if (!currentAccount) {
            return NextResponse.json(
                { error: "Account not found" },
                { status: 404 }
            );
        }

        // 5. Exclude the currently logged-in account
        // from duplicate checks in its own table.
        const excludeCurrent = (role) =>
            auth.role === role
                ? { NOT: { id: accountId } }
                : {};

        // 6. Check email and phone in all three tables.
        // Each table uses its correct phone column.

        const [
            citizenEmail,
            rescuerEmail,
            operatorEmail,
            citizenPhone,
            rescuerPhone,
            operatorPhone
        ] = await Promise.all([

            // Citizen email
            prisma.user.findFirst({
                where: {
                    email: cleanEmail,
                    ...excludeCurrent("Citizen")
                }
            }),

            // Rescuer email
            prisma.rescuer.findFirst({
                where: {
                    email: cleanEmail,
                    ...excludeCurrent("Rescuer")
                }
            }),

            // Operator email
            prisma.operator.findFirst({
                where: {
                    email: cleanEmail,
                    ...excludeCurrent("Operator")
                }
            }),

            // Citizen phone
            cleanPhone
                ? prisma.user.findFirst({
                    where: {
                        phone: cleanPhone,
                        ...excludeCurrent("Citizen")
                    }
                })
                : null,

            // Rescuer phone
            cleanPhone
                ? prisma.rescuer.findFirst({
                    where: {
                        contactNumber: cleanPhone,
                        ...excludeCurrent("Rescuer")
                    }
                })
                : null,

            // Operator phone
            cleanPhone
                ? prisma.operator.findFirst({
                    where: {
                        contactNumber: cleanPhone,
                        ...excludeCurrent("Operator")
                    }
                })
                : null
        ]);

        // 7. Prepare duplicate errors
        const errors = {};

        if (citizenEmail || rescuerEmail || operatorEmail) {
            errors.email =
                "This email is already being used by another account.";
        }

        if (citizenPhone || rescuerPhone || operatorPhone) {
            errors.phone =
                "This phone number is already being used by another account.";
        }

        // 8. Stop updating if duplicates are found
        if (Object.keys(errors).length > 0) {
            return NextResponse.json(
                {
                    error: "Please correct the highlighted fields.",
                    errors
                },
                { status: 409 }
            );
        }

        // 9. Update the account
        const updatedAccount = await models[auth.role].update({
            where: { id: accountId },
            data: {
                name: cleanName,
                email: cleanEmail,
                [phoneFields[auth.role]]: cleanPhone || null
            }
        });

        // 10. Return updated profile
        return NextResponse.json({
            message: "Profile updated successfully.",
            profile: {
                name: updatedAccount.name,
                email: updatedAccount.email,
                phone: updatedAccount[phoneFields[auth.role]] || ""
            }
        });

    } catch (error) {
        console.error("PROFILE PATCH ERROR:", error);

        if (error.code === "P2002") {
            return NextResponse.json(
                {
                    error: "This email is already registered.",
                    errors: {
                        email: "This email is already being used."
                    }
                },
                { status: 409 }
            );
        }

        return NextResponse.json(
            { error: "Unable to update profile." },
            { status: 500 }
        );
    }
}
