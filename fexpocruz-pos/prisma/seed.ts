import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import bcrypt from "bcryptjs";

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL ?? "file:./prisma/dev.db",
});
const prisma = new PrismaClient({ adapter });

async function main() {
  await prisma.inventoryLog.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  const adminPassword = await bcrypt.hash("admin123", 10);
  const cashierPassword = await bcrypt.hash("caja123", 10);

  await prisma.user.createMany({
    data: [
      {
        name: "Kevin Admin",
        email: "admin@nachos.com",
        password: adminPassword,
        role: "ADMIN",
      },
      {
        name: "Cajero 1",
        email: "caja@nachos.com",
        password: cashierPassword,
        role: "CASHIER",
      },
    ],
  });

  const categories = await Promise.all([
    prisma.category.create({
      data: { name: "Nachos", slug: "nachos", icon: "🧀", color: "#f59e0b", sortOrder: 1 },
    }),
    prisma.category.create({
      data: { name: "Combos", slug: "combos", icon: "🍱", color: "#ef4444", sortOrder: 2 },
    }),
    prisma.category.create({
      data: { name: "Bebidas", slug: "bebidas", icon: "🥤", color: "#3b82f6", sortOrder: 3 },
    }),
    prisma.category.create({
      data: { name: "Extras", slug: "extras", icon: "➕", color: "#8b5cf6", sortOrder: 4 },
    }),
  ]);

  const [nachos, combos, bebidas, extras] = categories;

  const products = [
    { name: "Nachos Clásicos", description: "Totopos con queso cheddar fundido", price: 15, emoji: "🧀", categoryId: nachos.id, stock: 120, minStock: 20 },
    { name: "Nachos Supremos", description: "Carne, jalapeños, guacamole y crema", price: 25, emoji: "🔥", categoryId: nachos.id, stock: 85, minStock: 15 },
    { name: "Nachos BBQ", description: "Pollo BBQ, cebolla caramelizada y queso", price: 28, emoji: "🍗", categoryId: nachos.id, stock: 60, minStock: 12 },
    { name: "Nachos Vegetarianos", description: "Frijoles, pico de gallo, aguacate", price: 22, emoji: "🥑", categoryId: nachos.id, stock: 45, minStock: 10 },
    { name: "Combo Familiar", description: "2 nachos supremos + 2 bebidas + papas", price: 55, emoji: "👨‍👩‍👧‍👦", categoryId: combos.id, stock: 40, minStock: 8 },
    { name: "Combo Pareja", description: "1 nacho clásico + 1 supremo + 2 bebidas", price: 38, emoji: "💑", categoryId: combos.id, stock: 50, minStock: 10 },
    { name: "Combo Express", description: "Nachos clásicos + bebida mediana", price: 22, emoji: "⚡", categoryId: combos.id, stock: 70, minStock: 15 },
    { name: "Coca-Cola 500ml", description: "Refresco frío", price: 8, emoji: "🥤", categoryId: bebidas.id, stock: 200, minStock: 30 },
    { name: "Jugo Natural", description: "Naranja, piña o maracuyá", price: 10, emoji: "🍊", categoryId: bebidas.id, stock: 80, minStock: 15 },
    { name: "Agua Mineral", description: "500ml", price: 5, emoji: "💧", categoryId: bebidas.id, stock: 150, minStock: 25 },
    { name: "Cerveza Nacional", description: "330ml bien fría", price: 12, emoji: "🍺", categoryId: bebidas.id, stock: 100, minStock: 20 },
    { name: "Extra Queso", description: "Porción adicional de queso", price: 5, emoji: "🧀", categoryId: extras.id, stock: 200, minStock: 30 },
    { name: "Extra Guacamole", description: "Porción de guacamole fresco", price: 6, emoji: "🥑", categoryId: extras.id, stock: 60, minStock: 10 },
    { name: "Extra Jalapeños", description: "Jalapeños picantes", price: 3, emoji: "🌶️", categoryId: extras.id, stock: 100, minStock: 15 },
  ];

  for (const product of products) {
    await prisma.product.create({ data: product });
  }

  const cashier = await prisma.user.findUnique({ where: { email: "caja@nachos.com" } });
  const allProducts = await prisma.product.findMany();

  for (let i = 0; i < 8; i++) {
    const product = allProducts[i % allProducts.length];
    const qty = Math.floor(Math.random() * 3) + 1;
    const subtotal = product.price * qty;

    await prisma.order.create({
      data: {
        orderNumber: 1001 + i,
        subtotal,
        total: subtotal,
        paymentMethod: ["EFECTIVO", "QR", "TARJETA"][i % 3],
        userId: cashier?.id,
        items: {
          create: {
            productId: product.id,
            quantity: qty,
            unitPrice: product.price,
            subtotal,
          },
        },
      },
    });
  }

  console.log("✅ Base de datos inicializada con menú de nachos Fexpocruz");
  console.log("   Admin: admin@nachos.com / admin123");
  console.log("   Caja:  caja@nachos.com / caja123");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
