
import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getUser } from "@/middlewares/jwtAuth";

export async function GET(request) {
    try {
        // 1. Verify Operator authentication
        const user = getUser(request);

        if (!user || user.role !== "Operator") {
            return NextResponse.json(
                {
                    success: false,
                    message: "Unauthorized"
                },
                { status: 401 }
            );
        }

        // 2. Get current dispatch mode
        const setting = await prisma.dispatchSetting.upsert({
            where: { id: 1 },
            update: {},
            create: {
                id: 1,
                autoAssignEnabled: true
            }
        });

        // 3. Fetch all rescue requests
        const requests = await prisma.rescueRequest.findMany({
            orderBy: {
                createdAt: "desc"
            }
        });

        // Collect IDs for related data
        const citizenIds = [
            ...new Set(requests.map(item => item.citizenId))
        ];

        const rescuerIds = [
            ...new Set(
                requests
                    .map(item => item.rescuerId)
                    .filter(id => id !== null)
            )
        ];

        const requestIds = requests.map(item => item.id);

        // 4. Fetch citizen information
        const citizens = citizenIds.length
            ? await prisma.user.findMany({
                where: {
                    id: { in: citizenIds }
                },
                select: {
                    id: true,
                    name: true,
                    phone: true
                }
            })
            : [];

        // 5. Fetch all rescuer teams
        const rescuers = await prisma.rescuer.findMany({
            select: {
                id: true,
                name: true,
                status: true,
                membersCount: true,
                boatCapacity: true,
                latitude: true,
                longitude: true
            },
            orderBy: {
                name: "asc"
            }
        });

        // 6. Fetch assigned rescuer information
        const assignedRescuers = rescuerIds.length
            ? await prisma.rescuer.findMany({
                where: {
                    id: { in: rescuerIds }
                },
                select: {
                    id: true,
                    name: true,
                    status: true,
                    membersCount: true,
                    boatCapacity: true
                }
            })
            : [];

        // 7. Fetch deployment records
        const deployments = requestIds.length
            ? await prisma.deployment.findMany({
                where: {
                    requestId: { in: requestIds }
                },
                orderBy: {
                    deployedAt: "desc"
                }
            })
            : [];

        // 8. Prepare lookup maps
        const citizenMap = new Map(
            citizens.map(citizen => [citizen.id, citizen])
        );

        const rescuerMap = new Map(
            assignedRescuers.map(rescuer => [rescuer.id, rescuer])
        );

        // Keep the latest deployment for each request
        const deploymentMap = new Map();

        for (const deployment of deployments) {
            if (!deploymentMap.has(deployment.requestId)) {
                deploymentMap.set(
                    deployment.requestId,
                    deployment
                );
            }
        }

        // 9. Combine all information
        const formattedRequests = requests.map(rescueRequest => ({
            ...rescueRequest,

            citizen: citizenMap.get(rescueRequest.citizenId) || null,

            rescuer: rescueRequest.rescuerId
                ? rescuerMap.get(rescueRequest.rescuerId) || null
                : null,

            deployment:
                deploymentMap.get(rescueRequest.id) || null
        }));

        // 10. Return monitoring data
        return NextResponse.json({
            success: true,

            autoAssignEnabled: setting.autoAssignEnabled,

            requests: formattedRequests,

            rescuers
        });

    } catch (error) {
        console.error("Operator Monitoring API Error:", error);

        return NextResponse.json(
            {
                success: false,
                message: "Failed to fetch monitoring data."
            },
            { status: 500 }
        );
    }
}
