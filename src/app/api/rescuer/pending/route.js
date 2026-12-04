// import {NextResponse} from "next/server";
// import prisma from "@/lib/db";
// import {getUser} from "@/middlewares/jwtAuth";

// export async function GET(request) {
//     try {
//         const user = getUser(request);
//         if (!user) {
//             return NextResponse.json(
//                 { error: "Unauthorized" },
//                 { status: 401 }
//             );
//         }
//         if (user.role !== "Rescuer") {
//             return NextResponse.json(
//                 { error: "Only rescuers can view pending tasks" },
//                 { status: 403 }
//             );
//         }
//         const id = user.userId;
//         const tasks = await prisma.RescueRequest.findMany({
//             where : {
//                 rescuerId: id,
//                 status: "ASSIGNED"
//             },
//         })
//         const ongoing = await prisma.RescueRequest.findMany({
//             where : {
//                 rescuerId: id,
//                 status: "IN_PROGRESS"
//             },
//         });
//         return NextResponse.json({
//             success: true,
//             tasks:tasks,
//             ongoing:ongoing
//         },
//         {
//             status: 200
//         })
//     }
//     catch (error){
//         return NextResponse.json({
//             success: false,
//             message: "Error fetching pending tasks"
//         },
//         {
//             status: 500
//         })
//     }
// }

// export async function PATCH(request) {
//     try {
//         const user = getUser(request);
//         if (!user) {
//             return NextResponse.json(
//                 { error: "Unauthorized" },
//                 { status: 401 }
//             );
//         }
//         if (user.role !== "Rescuer") {
//             return NextResponse.json(
//                 { error: "Only rescuers can view pending tasks" },
//                 { status: 403 }
//             );
//         }
//         const {id,status} = await request.json();
//         const update = await prisma.RescueRequest.update({
//             where: {
//                 id: Number(id)
//             },
//             data: {
//                 status: status
//             }
//         })
//         return NextResponse.json({
//             success: true,
//             message: "Task status updated successfully"
//         },
//         {
//             status: 200
//         })
//     }
//     catch (error) {
//         return NextResponse.json({
//             success: false,
//             message: "Error updating task status"
//         },
//         {
//             status: 500
//         })
//     }
// }






// import { NextResponse } from "next/server";
// import prisma from "@/lib/db";
// import { getUser } from "@/middlewares/jwtAuth";

// // GET: Fetch assigned and ongoing rescue operations
// export async function GET(request) {
//     try {
//         const user = getUser(request);

//         if (!user) {
//             return NextResponse.json(
//                 { success: false, message: "Unauthorized" },
//                 { status: 401 }
//             );
//         }

//         if (user.role !== "Rescuer") {
//             return NextResponse.json(
//                 { success: false, message: "Only rescuers can view tasks" },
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

//         const [tasks, ongoing] = await Promise.all([
//             prisma.rescueRequest.findMany({
//                 where: {
//                     rescuerId,
//                     status: "ASSIGNED"
//                 },
//                 orderBy: {
//                     createdAt: "desc"
//                 }
//             }),

//             prisma.rescueRequest.findMany({
//                 where: {
//                     rescuerId,
//                     status: "IN_PROGRESS"
//                 },
//                 orderBy: {
//                     createdAt: "desc"
//                 }
//             })
//         ]);

//         return NextResponse.json({
//             success: true,
//             tasks,
//             ongoing
//         });
//     } catch (error) {
//         console.error("FETCH RESCUER TASKS ERROR:", error);

//         return NextResponse.json(
//             {
//                 success: false,
//                 message: "Error fetching rescue tasks"
//             },
//             { status: 500 }
//         );
//     }
// }


// // PATCH: Update rescue operation status
// export async function PATCH(request) {
//     try {
//         const user = getUser(request);

//         if (!user) {
//             return NextResponse.json(
//                 { success: false, message: "Unauthorized" },
//                 { status: 401 }
//             );
//         }

//         if (user.role !== "Rescuer") {
//             return NextResponse.json(
//                 { success: false, message: "Only rescuers can update tasks" },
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

//         const body = await request.json();
//         const requestId = Number(body.id);
//         const newStatus = body.status;

//         if (!Number.isInteger(requestId) || requestId <= 0) {
//             return NextResponse.json(
//                 { success: false, message: "Invalid rescue request ID" },
//                 { status: 400 }
//             );
//         }

//         const validTransitions = {
//             ASSIGNED: "IN_PROGRESS",
//             IN_PROGRESS: "RESCUED"
//         };

//         if (!["IN_PROGRESS", "RESCUED"].includes(newStatus)) {
//             return NextResponse.json(
//                 { success: false, message: "Invalid status" },
//                 { status: 400 }
//             );
//         }

//         // Find a request assigned to this rescuer
//         const rescueRequest = await prisma.rescueRequest.findFirst({
//             where: {
//                 id: requestId,
//                 rescuerId
//             },
//             select: {
//                 id: true,
//                 status: true
//             }
//         });

//         if (!rescueRequest) {
//             return NextResponse.json(
//                 {
//                     success: false,
//                     message: "Rescue request not found or not assigned to you"
//                 },
//                 { status: 404 }
//             );
//         }

//         // Check the allowed status transition
//         if (validTransitions[rescueRequest.status] !== newStatus) {
//             return NextResponse.json(
//                 {
//                     success: false,
//                     message: `Cannot change status from ${rescueRequest.status} to ${newStatus}`
//                 },
//                 { status: 400 }
//             );
//         }

//         // Conditional update prevents overwriting a concurrent status change
//         const update = await prisma.rescueRequest.updateMany({
//             where: {
//                 id: requestId,
//                 rescuerId,
//                 status: rescueRequest.status
//             },
//             data: {
//                 status: newStatus
//             }
//         });

//         if (update.count === 0) {
//             return NextResponse.json(
//                 {
//                     success: false,
//                     message: "Task status changed already. Please refresh."
//                 },
//                 { status: 409 }
//             );
//         }

//         return NextResponse.json({
//             success: true,
//             message: newStatus === "IN_PROGRESS"
//                 ? "Rescue operation started successfully"
//                 : "Rescue operation completed successfully"
//         });

//     } catch (error) {
//         console.error("UPDATE RESCUE TASK ERROR:", error);

//         return NextResponse.json(
//             {
//                 success: false,
//                 message: "Error updating rescue task"
//             },
//             { status: 500 }
//         );
//     }
// }



import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/db";
import { getUser } from "@/middlewares/jwtAuth";

// GET: Fetch assigned and ongoing rescue operations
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
                { success: false, message: "Only rescuers can view tasks" },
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

        const [tasks, ongoing] = await Promise.all([
            prisma.rescueRequest.findMany({
                where: { rescuerId, status: "ASSIGNED" },
                orderBy: { createdAt: "desc" }
            }),
            prisma.rescueRequest.findMany({
                where: { rescuerId, status: "IN_PROGRESS" },
                orderBy: { createdAt: "desc" }
            })
        ]);

        return NextResponse.json({
            success: true,
            tasks,
            ongoing
        });
    } catch (error) {
        console.error("FETCH RESCUER TASKS ERROR:", error);

        return NextResponse.json(
            {
                success: false,
                message: "Error fetching rescue tasks"
            },
            { status: 500 }
        );
    }
}

// PATCH: Start a rescue operation
// Completion is handled separately by /api/rescuer/complete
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
                { success: false, message: "Only rescuers can update tasks" },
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

        if (!Number.isInteger(requestId) || requestId <= 0) {
            return NextResponse.json(
                { success: false, message: "Invalid rescue request ID" },
                { status: 400 }
            );
        }

        if (body.status !== "IN_PROGRESS") {
            return NextResponse.json(
                {
                    success: false,
                    message:
                        "Only starting a rescue is allowed here. Use the completion endpoint to mark a rescue as rescued."
                },
                { status: 400 }
            );
        }

        let result;

        for (let attempt = 1; attempt <= 3; attempt++) {
            try {
                result = await prisma.$transaction(
                    async (tx) => {
                        const rescueRequest =
                            await tx.rescueRequest.findFirst({
                                where: {
                                    id: requestId,
                                    rescuerId
                                },
                                select: {
                                    id: true,
                                    status: true,
                                    peopleAffected: true
                                }
                            });

                        if (!rescueRequest) {
                            throw new Error("REQUEST_NOT_FOUND");
                        }

                        if (rescueRequest.status !== "ASSIGNED") {
                            throw new Error("INVALID_REQUEST_STATUS");
                        }

                        const peopleAffected =
                            rescueRequest.peopleAffected;

                        if (
                            !Number.isInteger(peopleAffected) ||
                            peopleAffected <= 0
                        ) {
                            throw new Error("INVALID_PEOPLE_COUNT");
                        }

                        // Deduct capacity only if enough is available.
                        const capacityUpdate =
                            await tx.rescuer.updateMany({
                                where: {
                                    id: rescuerId,
                                    boatCapacity: {
                                        gte: peopleAffected
                                    }
                                },
                                data: {
                                    boatCapacity: {
                                        decrement: peopleAffected
                                    }
                                }
                            });

                        if (capacityUpdate.count !== 1) {
                            throw new Error("INSUFFICIENT_CAPACITY");
                        }

                        // Change status only if it is still ASSIGNED.
                        const statusUpdate =
                            await tx.rescueRequest.updateMany({
                                where: {
                                    id: requestId,
                                    rescuerId,
                                    status: "ASSIGNED"
                                },
                                data: {
                                    status: "IN_PROGRESS"
                                }
                            });

                        if (statusUpdate.count !== 1) {
                            throw new Error("REQUEST_ALREADY_CHANGED");
                        }

                        const rescuer = await tx.rescuer.findUnique({
                            where: { id: rescuerId },
                            select: { boatCapacity: true }
                        });

                        return {
                            boatCapacity: rescuer.boatCapacity,
                            deducted: peopleAffected
                        };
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
            message: "Rescue started. Boat capacity deducted successfully.",
            boatCapacity: result.boatCapacity,
            deductedCapacity: result.deducted
        });
    } catch (error) {
        console.error("START RESCUE ERROR:", error);

        const errors = {
            REQUEST_NOT_FOUND: [
                "Rescue request not found or not assigned to you",
                404
            ],
            INVALID_REQUEST_STATUS: [
                "This request is not in the assigned state",
                400
            ],
            INVALID_PEOPLE_COUNT: [
                "Invalid number of people in this rescue request",
                400
            ],
            INSUFFICIENT_CAPACITY: [
                "Insufficient boat capacity for this rescue operation",
                400
            ],
            REQUEST_ALREADY_CHANGED: [
                "Task status changed already. Please refresh.",
                409
            ]
        };

        const knownError = errors[error.message];

        return NextResponse.json(
            {
                success: false,
                message: knownError
                    ? knownError[0]
                    : "Error starting rescue operation"
            },
            { status: knownError ? knownError[1] : 500 }
        );
    }
}
