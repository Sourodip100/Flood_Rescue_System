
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
    "FUEL"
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
                name: resource.toUpperCase(),
                unit: "units",
                quantity: 0
            };
        }

        return {
            ...resource,
            name: String(resource.name || "").toUpperCase(),
            quantity: Number(resource.quantity) || 0
        };
    });
}

export async function PATCH(request) {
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
                    message: "Only rescuers can complete rescue operations"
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

        const body = await request.json();
        const requestId = Number(body.id);
        const submittedResources = body.resourcesUsed;

        if (!Number.isInteger(requestId) || requestId <= 0) {
            return NextResponse.json(
                { success: false, message: "Invalid rescue request ID" },
                { status: 400 }
            );
        }

        if (!Array.isArray(submittedResources)) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Please provide the resources used"
                },
                { status: 400 }
            );
        }

        // Validate and combine duplicate resource entries.
        const resourceMap = new Map();

        for (const item of submittedResources) {
            const name = String(item?.name || "").toUpperCase();
            const quantity = Number(item?.quantity);

            if (
                !VALID_RESOURCES.includes(name) ||
                !Number.isInteger(quantity) ||
                quantity <= 0
            ) {
                return NextResponse.json(
                    {
                        success: false,
                        message: "Invalid resource name or quantity"
                    },
                    { status: 400 }
                );
            }

            resourceMap.set(
                name,
                (resourceMap.get(name) || 0) + quantity
            );
        }

        const resourcesUsed = Array.from(
            resourceMap,
            ([name, quantity]) => ({ name, quantity })
        );

        let result;

        for (let attempt = 1; attempt <= 3; attempt++) {
            try {
                result = await prisma.$transaction(
                    async (tx) => {
                        const rescueRequest =
                            await tx.rescueRequest.findFirst({
                                where: {
                                    id: requestId,
                                    rescuerId,
                                    status: "IN_PROGRESS"
                                },
                                select: {
                                    id: true,
                                    peopleAffected: true,
                                    status: true
                                }
                            });

                        if (!rescueRequest) {
                            throw new Error("REQUEST_NOT_IN_PROGRESS");
                        }

                        const rescuer = await tx.rescuer.findUnique({
                            where: { id: rescuerId },
                            select: {
                                resources: true,
                                boatCapacity: true
                            }
                        });

                        if (!rescuer) {
                            throw new Error("RESCUER_NOT_FOUND");
                        }

                        const inventory = normalizeResources(
                            rescuer.resources
                        );

                        // Validate every requested resource against inventory.
                        for (const used of resourcesUsed) {
                            const index = inventory.findIndex(
                                (item) => item.name === used.name
                            );

                            if (index === -1) {
                                throw new Error("RESOURCE_NOT_ASSIGNED");
                            }

                            if (used.quantity > inventory[index].quantity) {
                                throw new Error("INSUFFICIENT_STOCK");
                            }

                            inventory[index] = {
                                ...inventory[index],
                                quantity:
                                    inventory[index].quantity -
                                    used.quantity
                            };
                        }

                        // Restore the capacity deducted when rescue started.
                        const capacityToRestore =
                            rescueRequest.peopleAffected;

                        // const statusUpdate =
                        //     await tx.rescueRequest.updateMany({
                        //         where: {
                        //             id: requestId,
                        //             rescuerId,
                        //             status: "IN_PROGRESS"
                        //         },
                        //         data: {
                        //             status: "RESCUED"
                        //         }
                        //     });

                        // if (statusUpdate.count !== 1) {
                        //     throw new Error("REQUEST_ALREADY_COMPLETED");
                        // }

                        // const remainingRequests = await tx.rescueRequest.count({
                        //     where: {
                        //         rescuerId: rescuerId,
                        //         status: {
                        //             in: ["ASSIGNED", "IN_PROGRESS"]
                        //         }
                        //     }
                        // });

                        // if (remainingRequests === 0) {
                        //     await tx.rescuer.update({
                        //         where: { id: rescuerId },
                        //         data: {
                        //             status: "AVAILABLE"
                        //         }
                        //     });
                        // } else {
                        //     await tx.rescuer.update({
                        //         where: { id: rescuerId },
                        //         data: {
                        //             status: "DEPLOYED"
                        //         }
                        //     });
                        // }


                        // const updatedRescuer =
                        //     await tx.rescuer.update({
                        //         where: { id: rescuerId },
                        //         data: {
                        //             resources: inventory,
                        //             boatCapacity: {
                        //                 increment: capacityToRestore
                        //             }
                        //         },
                        //         select: {
                        //             boatCapacity: true,
                        //             resources: true
                        //         }
                        //     });

                        // // Keep capacity usage in the existing JSON field.
                        // // It is recorded for history, not deducted as inventory.
                        // const historyResources = [
                        //     ...resourcesUsed,
                        //     {
                        //         name: "BOAT_CAPACITY",
                        //         unit: "people",
                        //         quantity: capacityToRestore
                        //     }
                        // ];

                        // await tx.deployment.create({
                        //     data: {
                        //         requestId,
                        //         rescuerId,
                        //         resourcesUsed: historyResources,
                        //         notes: `Boat capacity used: ${capacityToRestore} people`,
                        //         completedAt: new Date()
                        //     }
                        // });


                        // Mark the current rescue request as completed.
                        const statusUpdate = await tx.rescueRequest.updateMany({
                            where: {
                                id: requestId,
                                rescuerId,
                                status: "IN_PROGRESS"
                            },
                            data: {
                                status: "RESCUED"
                            }
                        });

                        if (statusUpdate.count !== 1) {
                            throw new Error("REQUEST_ALREADY_COMPLETED");
                        }

                        // Prepare completion history.
                        const historyResources = [
                            ...resourcesUsed,
                            {
                                name: "BOAT_CAPACITY",
                                unit: "people",
                                quantity: capacityToRestore
                            }
                        ];

                        // Update the existing deployment record.
                        // Do not create a second deployment record.
                        const deploymentUpdate = await tx.deployment.updateMany({
                            where: {
                                requestId,
                                rescuerId,
                                completedAt: null
                            },
                            data: {
                                resourcesUsed: historyResources,
                                notes: `Boat capacity used: ${capacityToRestore} people`,
                                completedAt: new Date()
                            }
                        });

                        console.log("Completed deployment records:", deploymentUpdate.count);

                        // Check whether any other assigned or ongoing requests remain.
                        const remainingRequests = await tx.rescueRequest.count({
                            where: {
                                rescuerId,
                                status: {
                                    in: ["ASSIGNED", "IN_PROGRESS"]
                                }
                            }
                        });

                        // Determine the rescuer's next status.
                        const nextRescuerStatus =
                            remainingRequests === 0 ? "AVAILABLE" : "DEPLOYED";

                        console.log("Remaining requests:", remainingRequests);
                        console.log("Next rescuer status:", nextRescuerStatus);

                        // Update inventory, boat capacity and status together.
                        const updatedRescuer = await tx.rescuer.update({
                            where: {
                                id: rescuerId
                            },
                            data: {
                                status: nextRescuerStatus,
                                resources: inventory,
                                boatCapacity: {
                                    increment: capacityToRestore
                                }
                            },
                            select: {
                                status: true,
                                boatCapacity: true,
                                resources: true
                            }
                        });

                        return {
                            resources: updatedRescuer.resources,
                            boatCapacity: updatedRescuer.boatCapacity,
                            capacityRestored: capacityToRestore,
                            rescuerStatus: updatedRescuer.status,
                            remainingRequests
                        };

                        // return {
                        //     resources: updatedRescuer.resources,
                        //     boatCapacity: updatedRescuer.boatCapacity,
                        //     capacityRestored: capacityToRestore
                        // };
                    },
                    {
                        isolationLevel:
                            Prisma.TransactionIsolationLevel.Serializable
                    }
                );

                break;
            } catch (error) {
                if (error.code === "P2034" && attempt < 3) {
                    continue;
                }
                throw error;
            }
        }

        return NextResponse.json({
            success: true,
            message: "Rescue completed successfully",
            resources: result.resources,
            boatCapacity: result.boatCapacity,
            capacityRestored: result.capacityRestored,
            rescuerStatus: result.rescuerStatus,
            remainingRequests: result.remainingRequests
        });
    } catch (error) {
        console.error("COMPLETE RESCUE ERROR:", error);

        const errors = {
            REQUEST_NOT_IN_PROGRESS: [
                "Request not found, not assigned to you, or already completed",
                404
            ],
            RESCUER_NOT_FOUND: [
                "Rescuer account not found",
                404
            ],
            RESOURCE_NOT_ASSIGNED: [
                "One or more resources are not assigned to your team",
                403
            ],
            INSUFFICIENT_STOCK: [
                "Insufficient resource stock available",
                400
            ],
            REQUEST_ALREADY_COMPLETED: [
                "This rescue operation has already been completed",
                409
            ]
        };

        const knownError = errors[error.message];

        return NextResponse.json(
            {
                success: false,
                message: knownError
                    ? knownError[0]
                    : "Failed to complete rescue operation"
            },
            { status: knownError ? knownError[1] : 500 }
        );
    }
}
