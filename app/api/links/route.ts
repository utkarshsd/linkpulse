import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function generateAlias(length = 7) {
    const characters =
        "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

    return Array.from(
        { length },
        () => characters[Math.floor(Math.random() * characters.length)]
    ).join("");
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const originalUrl = body.originalUrl?.trim();
        const customAlias = body.alias?.trim();
        const expiresAt = body.expiresAt;

        if (!originalUrl) {
            return NextResponse.json(
                { error: "A URL is required." },
                { status: 400 }
            );
        }

        let parsedUrl: URL;

        try {
            parsedUrl = new URL(originalUrl);
        } catch {
            return NextResponse.json(
                { error: "Enter a valid URL including http:// or https://." },
                { status: 400 }
            );
        }

        if (!["http:", "https:"].includes(parsedUrl.protocol)) {
            return NextResponse.json(
                { error: "Only HTTP and HTTPS URLs are supported." },
                { status: 400 }
            );
        }

        if (customAlias && !/^[a-zA-Z0-9_-]{3,30}$/.test(customAlias)) {
            return NextResponse.json(
                {
                    error:
                        "The alias must be 3–30 characters and use only letters, numbers, hyphens, or underscores.",
                },
                { status: 400 }
            );
        }

        let alias = customAlias || generateAlias();

        if (!customAlias) {
            while (await prisma.link.findUnique({ where: { alias } })) {
                alias = generateAlias();
            }
        }

        const existingLink = await prisma.link.findUnique({
            where: { alias },
        });

        if (existingLink) {
            return NextResponse.json(
                { error: "That custom alias is already taken." },
                { status: 409 }
            );
        }

        const link = await prisma.link.create({
            data: {
                originalUrl: parsedUrl.toString(),
                alias,
                expiresAt: expiresAt ? new Date(expiresAt) : null,
            },
        });

        return NextResponse.json(link, { status: 201 });
    } catch {
        return NextResponse.json(
            { error: "Unable to create the short link." },
            { status: 500 }
        );
    }
}

export async function GET() {
    const links = await prisma.link.findMany({
        include: {
            _count: {
                select: { clicks: true },
            },
        },
        orderBy: {
            createdAt: "desc",
        },
    });

    return NextResponse.json(links);
}