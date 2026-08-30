import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSession } from "@/lib/auth";
import { eventBus } from "@/lib/events";

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(["ADMIN", "CASHIER"]);
    const body = await request.json();
    const { items, paymentMethod, notes } = body as {
      items: Array<{ productId: string; quantity: number }>;
      paymentMethod: string;
      notes?: string;
    };

    if (!items?.length) {
      return NextResponse.json({ error: "Carrito vacío" }, { status: 400 });
    }

    const productIds = items.map((i) => i.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, active: true },
    });

    if (products.length !== productIds.length) {
      return NextResponse.json({ error: "Producto no encontrado" }, { status: 400 });
    }

    for (const item of items) {
      const product = products.find((p) => p.id === item.productId)!;
      if (product.stock < item.quantity) {
        return NextResponse.json(
          { error: `Stock insuficiente: ${product.name} (${product.stock} disponibles)` },
          { status: 400 }
        );
      }
    }

    const lastOrder = await prisma.order.findFirst({
      orderBy: { orderNumber: "desc" },
    });
    const orderNumber = (lastOrder?.orderNumber ?? 1000) + 1;

    let subtotal = 0;
    const orderItems = items.map((item) => {
      const product = products.find((p) => p.id === item.productId)!;
      const itemSubtotal = product.price * item.quantity;
      subtotal += itemSubtotal;
      return {
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: product.price,
        subtotal: itemSubtotal,
      };
    });

    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          orderNumber,
          subtotal,
          total: subtotal,
          paymentMethod: paymentMethod ?? "EFECTIVO",
          notes,
          userId: session.id,
          items: { create: orderItems },
        },
        include: {
          items: { include: { product: true } },
          user: true,
        },
      });

      for (const item of items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        });
        await tx.inventoryLog.create({
          data: {
            productId: item.productId,
            type: "SALE",
            quantity: -item.quantity,
            note: `Venta #${orderNumber}`,
          },
        });
      }

      return created;
    });

    eventBus.emit({ type: "sale", data: order });
    eventBus.emit({ type: "inventory", data: { updated: true } });

    return NextResponse.json({ order });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }
    return NextResponse.json({ error: "Error al procesar venta" }, { status: 500 });
  }
}

export async function GET() {
  try {
    await requireSession(["ADMIN"]);
    const orders = await prisma.order.findMany({
      include: {
        items: { include: { product: true } },
        user: true,
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return NextResponse.json({ orders });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }
    return NextResponse.json({ error: "Error del servidor" }, { status: 500 });
  }
}
