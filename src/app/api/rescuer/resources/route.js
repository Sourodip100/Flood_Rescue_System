
// import { NextResponse } from "next/server";
// import { Prisma } from "@prisma/client";
// import prisma from "@/lib/db";
// import { getUser } from "@/middlewares/jwtAuth";

// function normalizeResources(resources) {
//     if (typeof resources === "string") {
//         try {
//             resources = JSON.parse(resources);
//         } catch {
//             return [];
//         }
//     }

//     if (!Array.isArray(resources)) return [];

//     return resources.map((resource) => {
//         if (typeof resource === "string") {
//             return {
//                 name: resource,
//                 unit: "units",
//                 quantity: 0,
//             };
//         }

//         return {
//             ...resource,
//             quantity: Number(resource.quantity) || 0,
//         };
//     });
// }

// export async function PATCH(request) {
//     try {
//         // 1. Authenticate user
//         const user = getUser(request);

//         if (!user) {
//             return NextResponse.json(
//                 { success: false, message: "Unauthorized" },
//                 { status: 401 }
//             );
//         }

//         // 2. Verify rescuer role
//         if (user.role !== "Rescuer") {
//             return NextResponse.json(
//                 { success: false, message: "Only rescuers can update inventory" },
//                 { status: 403 }
//             );
//         }

//         const rescuerId = Number(user.userId);

//         if (!Number.isInteger(rescuerId) || rescuerId <= 0) {
//             return NextResponse.json(
//                 { success: false, message: "Invalid rescuer account" },
//                 { status: 401 }
//             );
//         }

//         // 3. Read request body
//         const { name, action, quantity } = await request.json();

//         if (
//             typeof name !== "string" ||
//             !name.trim() ||
//             !["ADD", "USE"].includes(action) ||
//             !Number.isInteger(quantity) ||
//             quantity <= 0
//         ) {
//             return NextResponse.json(
//                 {
//                     success: false,
//                     message: "Invalid resource name, action or quantity",
//                 },
//                 { status: 400 }
//             );
//         }

//         const resourceName = name.trim().toUpperCase();

//         // 4. Update inventory using a serializable transaction.
//         // Retry if another transaction modifies the same record concurrently.
//         let updatedResources;

//         for (let attempt = 1; attempt <= 3; attempt++) {
//             try {
//                 updatedResources = await prisma.$transaction(
//                     async (tx) => {
//                         const rescuer = await tx.rescuer.findUnique({
//                             where: { id: rescuerId },
//                             select: { resources: true },
//                         });

//                         if (!rescuer) {
//                             throw new Error("RESCUER_NOT_FOUND");
//                         }

//                         const resources = normalizeResources(rescuer.resources);

//                         // Find only a resource authorized for this rescuer.
//                         const resourceIndex = resources.findIndex(
//                             (resource) =>
//                                 resource.name?.toUpperCase() === resourceName
//                         );

//                         if (resourceIndex === -1) {
//                             throw new Error("RESOURCE_NOT_ASSIGNED");
//                         }

//                         const currentQuantity =
//                             Number(resources[resourceIndex].quantity) || 0;

//                         // Prevent stock from becoming negative.
//                         if (action === "USE" && quantity > currentQuantity) {
//                             throw new Error("INSUFFICIENT_STOCK");
//                         }

//                         const newQuantity =
//                             action === "ADD"
//                                 ? currentQuantity + quantity
//                                 : currentQuantity - quantity;

//                         resources[resourceIndex] = {
//                             ...resources[resourceIndex],
//                             quantity: newQuantity,
//                         };

//                         await tx.rescuer.update({
//                             where: { id: rescuerId },
//                             data: {
//                                 resources: resources,
//                             },
//                         });

//                         return resources;
//                     },
//                     {
//                         isolationLevel:
//                             Prisma.TransactionIsolationLevel.Serializable,
//                     }
//                 );

//                 break;
//             } catch (error) {
//                 // Retry serialization conflicts.
//                 if (error.code === "P2034" && attempt < 3) {
//                     continue;
//                 }

//                 throw error;
//             }
//         }

//         // 5. Return updated inventory
//         return NextResponse.json(
//             {
//                 success: true,
//                 message:
//                     action === "ADD"
//                         ? "Resource stock added successfully"
//                         : "Resource stock deducted successfully",
//                 resources: updatedResources,
//             },
//             { status: 200 }
//         );

//     } catch (error) {
//         console.error("RESCUER RESOURCE UPDATE ERROR:", error);

//         if (error.message === "RESCUER_NOT_FOUND") {
//             return NextResponse.json(
//                 { success: false, message: "Rescuer account not found" },
//                 { status: 404 }
//             );
//         }

//         if (error.message === "RESOURCE_NOT_ASSIGNED") {
//             return NextResponse.json(
//                 {
//                     success: false,
//                     message: "This resource is not assigned to your team",
//                 },
//                 { status: 403 }
//             );
//         }

//         if (error.message === "INSUFFICIENT_STOCK") {
//             return NextResponse.json(
//                 {
//                     success: false,
//                     message: "Insufficient stock available",
//                 },
//                 { status: 400 }
//             );
//         }

//         return NextResponse.json(
//             {
//                 success: false,
//                 message: "Failed to update resource inventory",
//             },
//             { status: 500 }
//         );
//     }
// }



import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/db";
import { getUser } from "@/middlewares/jwtAuth";

const VALID_RESOURCES = [
    "BOAT",
    "AMBULANCE",
    "RESCUE_KIT",
    "FOOD_SUPPLY",
    "MEDICAL_KIT",
    "WATER_SUPPLY",
    "LIFE_JACKET",
    "BLANKET",
    "CLOTHING",
    "RESCUE_ROPE",
    "OXYGEN_CYLINDER",
    "BABY_SUPPLIES",
    "SANITARY_KIT",
    "FLASHLIGHT",
    "BATTERY",
    "FUEL",
];

function normalizeResources(resources) {
    if (typeof resources === "string") {
        try {
            resources = JSON.parse(resources);
        } catch {
            return [];
        }
    }

    if (!Array.isArray(resources)) return [];

    return resources.map((resource) => {
        if (typeof resource === "string") {
            return {
                name: resource,
                unit: "units",
                quantity: 0,
            };
        }

        return {
            ...resource,
            quantity: Number(resource.quantity) || 0,
        };
    });
}

export async function PATCH(request) {
    try {
        // 1. Authenticate user
        const user = getUser(request);

        if (!user) {
            return NextResponse.json(
                { success: false, message: "Unauthorized" },
                { status: 401 }
            );
        }

        // 2. Verify rescuer role
        if (user.role !== "Rescuer") {
            return NextResponse.json(
                {
                    success: false,
                    message: "Only rescuers can update inventory",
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

        // 3. Validate request
        const { name, action, quantity } = await request.json();

        if (
            typeof name !== "string" ||
            !name.trim() ||
            !["ADD", "USE", "RETURN"].includes(action) ||
            !Number.isInteger(quantity) ||
            quantity <= 0
        ) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Invalid resource name, action or quantity",
                },
                { status: 400 }
            );
        }

        const resourceName = name.trim().toUpperCase();

        if (!VALID_RESOURCES.includes(resourceName)) {
            return NextResponse.json(
                { success: false, message: "Invalid resource type" },
                { status: 400 }
            );
        }

        let updatedResources;

        // 4. Perform all stock operations transactionally.
        for (let attempt = 1; attempt <= 3; attempt++) {
            try {
                updatedResources = await prisma.$transaction(
                    async (tx) => {
                        const rescuer = await tx.rescuer.findUnique({
                            where: { id: rescuerId },
                            select: { resources: true },
                        });

                        if (!rescuer) {
                            throw new Error("RESCUER_NOT_FOUND");
                        }

                        const resources = normalizeResources(
                            rescuer.resources
                        );

                        const resourceIndex = resources.findIndex(
                            (resource) =>
                                resource.name?.toUpperCase() === resourceName
                        );

                        if (resourceIndex === -1) {
                            throw new Error("RESOURCE_NOT_ASSIGNED");
                        }

                        const currentQuantity =
                            resources[resourceIndex].quantity;

                        // Prevent team inventory from becoming negative.
                        if (
                            (action === "USE" || action === "RETURN") &&
                            quantity > currentQuantity
                        ) {
                            throw new Error("INSUFFICIENT_TEAM_STOCK");
                        }

                        // ----------------------------------
                        // ACTION 1: ADD STOCK TO TEAM
                        // ----------------------------------
                        if (action === "ADD") {
                            // Find all central stock records
                            // belonging to this resource type.
                            const centralStocks =
                                await tx.resource.findMany({
                                    where: { type: resourceName },
                                    select: {
                                        id: true,
                                        available: true,
                                    },
                                    orderBy: { id: "asc" },
                                });

                            if (centralStocks.length === 0) {
                                throw new Error(
                                    "RESOURCE_NOT_IN_STOCK_ROOM"
                                );
                            }

                            const totalAvailable = centralStocks.reduce(
                                (total, stock) =>
                                    total + stock.available,
                                0
                            );

                            // Check central stock availability.
                            if (totalAvailable < quantity) {
                                throw new Error(
                                    "INSUFFICIENT_CENTRAL_STOCK"
                                );
                            }

                            // Deduct requested quantity across
                            // central stock records.
                            let remaining = quantity;

                            for (const stock of centralStocks) {
                                if (remaining <= 0) break;

                                const deduct = Math.min(
                                    stock.available,
                                    remaining
                                );

                                if (deduct <= 0) continue;

                                const result = await tx.resource.updateMany({
                                    where: {
                                        id: stock.id,
                                        available: { gte: deduct },
                                    },
                                    data: {
                                        available: { decrement: deduct },
                                    },
                                });

                                if (result.count !== 1) {
                                    throw new Error(
                                        "INSUFFICIENT_CENTRAL_STOCK"
                                    );
                                }

                                remaining -= deduct;
                            }

                            if (remaining > 0) {
                                throw new Error(
                                    "INSUFFICIENT_CENTRAL_STOCK"
                                );
                            }
                        }

                        // ----------------------------------
                        // ACTION 2: USE TEAM STOCK
                        // ----------------------------------
                        if (action === "USE") {
                            // No central stock update.
                            // Resources are consumed by the team.
                        }

                        // ----------------------------------
                        // ACTION 3: RETURN STOCK TO CENTRAL
                        // ----------------------------------
                        if (action === "RETURN") {
                            const centralResource =
                                await tx.resource.findFirst({
                                    where: { type: resourceName },
                                    select: { id: true },
                                    orderBy: { id: "asc" },
                                });

                            if (!centralResource) {
                                throw new Error(
                                    "RESOURCE_NOT_IN_STOCK_ROOM"
                                );
                            }

                            // Return resources to central stock.
                            await tx.resource.update({
                                where: { id: centralResource.id },
                                data: {
                                    available: { increment: quantity },
                                },
                            });
                        }

                        // ----------------------------------
                        // UPDATE TEAM INVENTORY
                        // ----------------------------------
                        const newQuantity =
                            action === "ADD"
                                ? currentQuantity + quantity
                                : currentQuantity - quantity;

                        resources[resourceIndex] = {
                            ...resources[resourceIndex],
                            quantity: newQuantity,
                        };

                        await tx.rescuer.update({
                            where: { id: rescuerId },
                            data: {
                                resources: resources,
                            },
                        });

                        return resources;
                    },
                    {
                        isolationLevel:
                            Prisma.TransactionIsolationLevel.Serializable,
                    }
                );

                break;
            } catch (error) {
                // Retry concurrent transaction conflicts.
                if (error.code === "P2034" && attempt < 3) {
                    continue;
                }

                throw error;
            }
        }

        // 5. Success response
        const messages = {
            ADD: "Resources successfully transferred from central stock room to your team.",
            USE: "Resources successfully used from your team inventory.",
            RETURN: "Resources successfully returned to the central stock room.",
        };

        return NextResponse.json(
            {
                success: true,
                message: messages[action],
                resources: updatedResources,
            },
            { status: 200 }
        );

    } catch (error) {
        console.error("RESCUER RESOURCE UPDATE ERROR:", error);

        const errors = {
            RESCUER_NOT_FOUND: {
                message: "Rescuer account not found",
                status: 404,
            },
            RESOURCE_NOT_ASSIGNED: {
                message: "This resource is not assigned to your team",
                status: 403,
            },
            RESOURCE_NOT_IN_STOCK_ROOM: {
                message: "This resource does not exist in the central stock room",
                status: 404,
            },
            INSUFFICIENT_CENTRAL_STOCK: {
                message: "Insufficient central stock. Please request a smaller quantity.",
                status: 400,
            },
            INSUFFICIENT_TEAM_STOCK: {
                message: "Insufficient team inventory for this operation.",
                status: 400,
            },
        };

        const knownError = errors[error.message];

        if (knownError) {
            return NextResponse.json(
                {
                    success: false,
                    message: knownError.message,
                },
                { status: knownError.status }
            );
        }

        return NextResponse.json(
            {
                success: false,
                message: "Failed to update resource inventory",
            },
            { status: 500 }
        );
    }
}
