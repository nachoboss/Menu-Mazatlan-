import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSession } from "@/lib/auth";
import { eventBus } from "@/lib/events";

export async function GET() {
  try {
    await requireSession(["ADMIN"]);
    const inventory = await prisma.product.findMany({
      include: { category: true },
      orderBy: [{ stock: "asc" }, { name: "asc" }],
    });
    return NextResponse.json({ inventory });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }
    return NextResponse.json({ error: "Error del servidor" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    await requireSession(["ADMIN"]);
    const { productId, quantity, note } = await request.json();

    if (!productId || !quantity) {
      return NextResponse.json({ error: "Datos incompletos" }, { status: 400 });
    }

    const product = await prisma.product.update({
      where: { id: productId },
      data: { stock: { increment: quantity } },
      include: { category: true },
    });

    await prisma.inventoryLog.create({
      data: {
        productId,
        type: quantity > 0 ? "RESTOCK" : "ADJUSTMENT",
        quantity,
        note: note ?? "Ajuste manual",
      },
    });

    eventBus.emit({ type: "inventory", data: product });

    return NextResponse.json({ product });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }
    return NextResponse.json({ error: "Error del servidor" }, { status: 500 });
  }
}
