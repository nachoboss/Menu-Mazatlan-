import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSession } from "@/lib/auth";
import { startOfDay, endOfDay, subDays, format } from "date-fns";

export async function GET() {
  try {
    await requireSession(["ADMIN"]);
    const now = new Date();
    const todayStart = startOfDay(now);
    const todayEnd = endOfDay(now);

    const [
      todayOrders,
      allProducts,
      recentOrders,
      last7DaysOrders,
    ] = await Promise.all([
      prisma.order.findMany({
        where: { createdAt: { gte: todayStart, lte: todayEnd }, status: "COMPLETED" },
        include: { items: { include: { product: true } } },
      }),
      prisma.product.count({ where: { active: true } }),
      prisma.order.findMany({
        take: 10,
        orderBy: { createdAt: "desc" },
        include: { items: { include: { product: true } }, user: true },
      }),
      prisma.order.findMany({
        where: {
          createdAt: { gte: subDays(todayStart, 6) },
          status: "COMPLETED",
        },
        include: { items: { include: { product: true } } },
      }),
    ]);

    const lowStock = await prisma.product.findMany({
      where: { active: true },
      include: { category: true },
    }).then((products) =>
      products.filter((p) => p.stock <= p.minStock).sort((a, b) => a.stock - b.stock).slice(0, 10)
    );

    const todayRevenue = todayOrders.reduce((sum, o) => sum + o.total, 0);
    const todayOrderCount = todayOrders.length;
    const avgTicket = todayOrderCount > 0 ? todayRevenue / todayOrderCount : 0;

    const productSales: Record<string, { name: string; emoji: string; qty: number; revenue: number }> = {};
    for (const order of todayOrders) {
      for (const item of order.items) {
        const key = item.productId;
        if (!productSales[key]) {
          productSales[key] = {
            name: item.product.name,
            emoji: item.product.emoji,
            qty: 0,
            revenue: 0,
          };
        }
        productSales[key].qty += item.quantity;
        productSales[key].revenue += item.subtotal;
      }
    }

    const topProducts = Object.values(productSales)
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);

    const salesByDay: Record<string, { date: string; revenue: number; orders: number }> = {};
    for (let i = 6; i >= 0; i--) {
      const date = subDays(todayStart, i);
      const key = format(date, "yyyy-MM-dd");
      salesByDay[key] = { date: format(date, "EEE"), revenue: 0, orders: 0 };
    }

    for (const order of last7DaysOrders) {
      const key = format(order.createdAt, "yyyy-MM-dd");
      if (salesByDay[key]) {
        salesByDay[key].revenue += order.total;
        salesByDay[key].orders += 1;
      }
    }

    const paymentBreakdown = todayOrders.reduce(
      (acc, order) => {
        acc[order.paymentMethod] = (acc[order.paymentMethod] ?? 0) + order.total;
        return acc;
      },
      {} as Record<string, number>
    );

    const totalStock = await prisma.product.aggregate({ _sum: { stock: true } });

    return NextResponse.json({
      stats: {
        todayRevenue,
        todayOrderCount,
        avgTicket,
        totalProducts: allProducts,
        totalStock: totalStock._sum.stock ?? 0,
        lowStockCount: lowStock.length,
      },
      topProducts,
      salesByDay: Object.values(salesByDay),
      paymentBreakdown,
      recentOrders,
      lowStockProducts: lowStock,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }
    return NextResponse.json({ error: "Error del servidor" }, { status: 500 });
  }
}
