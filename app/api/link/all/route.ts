import { randomUUID } from "node:crypto";
import { getDataSource } from "@/_lib/db/dataSource";
import { Link } from "@/_lib/entities/Link";
import { type NextRequest, NextResponse } from "next/server";
import getHash from "@/_lib/utils/getHash";
import { X_DEVICE_ID } from "@/_lib/constants";

export const fetchCache = "default-no-store";

export async function GET(req: NextRequest) {
  try {
    const ip: string =
      process.env.NODE_ENV === "development"
        ? "127.0.0.1"
        : (req.headers.get("x-real-ip") as string);
    const hash = getHash(ip);
    const userDeviceId = req.headers.get(X_DEVICE_ID);

    const dataSource = await getDataSource();
    const linkRepo = dataSource.getMongoRepository(Link);

    let finalDeviceId = userDeviceId;

    await dataSource.transaction(async (manager) => {
      const transactionRepo = manager.getMongoRepository(Link);

      if (userDeviceId) {
        // Case 1: User already has a deviceId. Adopt any "unclaimed" links from this IP.
        await transactionRepo.updateMany(
          {
            ipHash: hash,
            $or: [{ deviceId: { $exists: false } }, { deviceId: null }],
          },
          { $set: { deviceId: userDeviceId } },
        );
      } else {
        // Case 2: User has NO deviceId. Try to find one from existing links on this IP.
        const existingLinks = await transactionRepo.find({
          where: { ipHash: hash },
        });

        const availableDeviceId = existingLinks.find(
          (l) => l.deviceId,
        )?.deviceId;

        if (availableDeviceId) {
          finalDeviceId = availableDeviceId;
          // Sync all other links from this IP to this deviceId
          await transactionRepo.updateMany(
            {
              ipHash: hash,
              $or: [{ deviceId: { $exists: false } }, { deviceId: null }],
            },
            { $set: { deviceId: finalDeviceId } },
          );
        } else {
          // No links have a deviceId yet, or no links exist. Generate a new one.
          finalDeviceId = randomUUID();
          if (existingLinks.length > 0) {
            await transactionRepo.updateMany(
              { ipHash: hash },
              { $set: { deviceId: finalDeviceId } },
            );
          }
        }
      }
    });

    // Final fetch of all links belonging to this deviceId
    const links = await linkRepo.find({
      where: { deviceId: finalDeviceId },
      order: { date: "DESC" },
    });

    const data = links.map((link) => ({
      id: link._id.toString(),
      link: link.link,
      description: link.description,
      isLink: link.isLink,
      date: link.date,
    }));

    return NextResponse.json({
      links: data,
      deviceId: finalDeviceId,
    });
  } catch (error) {
    console.error("Error in GET /api/link/all:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
