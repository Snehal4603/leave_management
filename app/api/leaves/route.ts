import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import jwt from "jsonwebtoken";

function getUser(req: Request) {
  const token = req.headers.get("authorization")?.split(" ")[1];
  if (!token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET!);
  } catch {
    return null;
  }
}

export async function GET(req: Request) {
  const user = getUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (user.role === "ADMIN") {
    const leaves = await prisma.leave.findMany({ include: { user: true } });
    return NextResponse.json(leaves);
  }

  const leaves = await prisma.leave.findMany({
    where: { userId: user.userId }, // ✅ match JWT payload
  });

  return NextResponse.json(leaves);
}

export async function POST(req: Request) {
  const user = getUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { type, startDate, endDate, reason } = body;
  if (!type || !startDate || !endDate || !reason) {
    return NextResponse.json({ error: "All fields are required" }, { status: 400 });
  }

  const start = new Date(startDate);
  const end = new Date(endDate);
  const diff = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;

  const leave = await prisma.leave.create({
    data: {
      type,
      startDate: start,
      endDate: end,
      days: diff,
      reason,
      userId: user.userId, // ✅ correct
    },
  });

  return NextResponse.json(leave);
}
