import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getUser } from "@/middlewares/jwtAuth";

export async function PATCH(request) {
    try {
        // 1. Authenticate Operator
        const user = getUser(request);

        if (!user || user.role !== "Operator") {
            return NextResponse.json(
                {
                    success: false,
                    message: "Unauthorized. Operator access required."
                },
                { status: 401 }
            );
        }

        // 2. Get request and rescuer IDs
        const body = await request.json();

        const requestId = Number(body.requestId);
        const rescuerId = Number(body.rescuerId);

        if (
            !Number.isInteger(requestId) ||
            !Number.isInteger(rescuerId) ||
            requestId <= 0 ||
            rescuerId <= 0
        ) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Valid requestId and rescuerId are required."
                },
                { status: 400 }
            );
        }

        // 3. Perform assignment in a transaction
        const result = await prisma.$transaction(async (tx) => {

            // Check dispatch mode
            const setting = await tx.dispatchSetting.findUnique({
                where: { id: 1 }
            });

            // Find rescue request
            const rescueRequest = await tx.rescueRequest.findUnique({
                where: { id: requestId }
            });

            if (!rescueRequest) {
                throw new Error("REQUEST_NOT_FOUND");
            }

            // Allow assignment in manual mode OR for an AWS-failed request
            const isManualMode = setting && !setting.autoAssignEnabled;

            const isAwsFailedRequest =
                setting?.autoAssignEnabled &&
                Boolean(rescueRequest.dispatchFailureReason);

            if (!isManualMode && !isAwsFailedRequest) {
                throw new Error("AUTOMATIC_MODE_ENABLED");
            }

            if (
                rescueRequest.status !== "PENDING" ||
                rescueRequest.rescuerId !== null
            ) {
                throw new Error("REQUEST_ALREADY_ASSIGNED");
            }

            // Find selected rescuer team
            const rescuer = await tx.rescuer.findUnique({
                where: { id: rescuerId }
            });

            if (!rescuer) {
                throw new Error("RESCUER_NOT_FOUND");
            }

            if (rescuer.status !== "AVAILABLE") {
                throw new Error("RESCUER_NOT_AVAILABLE");
            }

            // Check boat capacity
            if (
                rescuer.boatCapacity < rescueRequest.peopleAffected
            ) {
                throw new Error("INSUFFICIENT_BOAT_CAPACITY");
            }

            // 4. Update rescuer status
            const rescuerUpdate = await tx.rescuer.updateMany({
                where: {
                    id: rescuerId,
                    status: "AVAILABLE",
                    boatCapacity: {
                        gte: rescueRequest.peopleAffected
                    }
                },
                data: {
                    status: "DEPLOYED"
                }
            });

            if (rescuerUpdate.count === 0) {
                throw new Error("RESCUER_NOT_AVAILABLE");
            }

            // 5. Assign rescuer to rescue request
            const requestUpdate = await tx.rescueRequest.updateMany({
                where: {
                    id: requestId,
                    status: "PENDING",
                    rescuerId: null
                },
                data: {
                    status: "ASSIGNED",
                    rescuerId: rescuerId,

                    dispatchFailureReason: null,
                    dispatchFailureDetails: null,
                    dispatchFailedAt: null
                }
            });

            if (requestUpdate.count === 0) {
                throw new Error("REQUEST_ALREADY_ASSIGNED");
            }

            // 6. Create deployment record
            const deployment = await tx.deployment.create({
                data: {
                    requestId: requestId,
                    rescuerId: rescuerId,
                    assignedById: user.userId,
                    resourcesUsed: [],
                    notes: "Manually assigned by Operator."
                }
            });

            // 7. Notify assigned rescuer
            await tx.notification.create({
                data: {
                    title: "New Rescue Request Assigned!",
                    message: `You have been manually assigned rescue request #${requestId}. Location: ${rescueRequest.pin}.`,
                    type: "RESCUE_ASSIGNED",
                    rescuerId: rescuerId,
                    requestId: requestId
                }
            });

            return {
                deployment,
                rescuerName: rescuer.name
            };
        });

        // 8. Return success
        return NextResponse.json({
            success: true,
            message: "Rescue request assigned successfully.",
            deployment: result.deployment,
            rescuerName: result.rescuerName
        });

    } catch (error) {
        console.error("Manual Assignment Error:", error);

        const errors = {
            AUTOMATIC_MODE_ENABLED: {
                message: "Manual assignment is not allowed for this request while automatic dispatch is ON.",
                status: 409
            },
            REQUEST_NOT_FOUND: {
                message: "Rescue request not found.",
                status: 404
            },
            REQUEST_ALREADY_ASSIGNED: {
                message: "This request is no longer pending or has already been assigned.",
                status: 409
            },
            RESCUER_NOT_FOUND: {
                message: "Rescuer team not found.",
                status: 404
            },
            RESCUER_NOT_AVAILABLE: {
                message: "Selected rescuer team is no longer available.",
                status: 409
            },
            INSUFFICIENT_BOAT_CAPACITY: {
                message: "Selected team does not have sufficient boat capacity.",
                status: 400
            }
        };

        const knownError = errors[error.message];

        return NextResponse.json(
            {
                success: false,
                message: knownError
                    ? knownError.message
                    : "Failed to assign rescuer."
            },
            {
                status: knownError ? knownError.status : 500
            }
        );
    }
}
