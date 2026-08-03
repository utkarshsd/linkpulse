import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type RouteContext = {
    params: Promise<{ alias: string }>;
};

export async function GET(request: Request, context: RouteContext) {
    const { alias } = await context.params;

    const link = await prisma.link.findUnique({
        where: { alias },
    });

    if (!link) {
        return NextResponse.json(
            { error: "Short link not found." },
            { status: 404 }
        );
    }

    if (link.expiresAt && link.expiresAt <= new Date()) {
        return NextResponse.json(
            { error: "This short link has expired." },
            { status: 410 }
        );
    }

    const userAgent = request.headers.get("user-agent") || "";
    const referrer = request.headers.get("referer");

    await prisma.click.create({
        data: {
            linkId: link.id,
            referrer,
            browser: detectBrowser(userAgent),
            device: /mobile|android|iphone/i.test(userAgent)
                ? "Mobile"
                : "Desktop",
        },
    });

    return NextResponse.redirect(link.originalUrl);
}

function detectBrowser(userAgent: string) {
    if (/edg/i.test(userAgent)) return "Edge";
    if (/chrome/i.test(userAgent)) return "Chrome";
    if (/firefox/i.test(userAgent)) return "Firefox";
    if (/safari/i.test(userAgent)) return "Safari";
    return "Other";
}