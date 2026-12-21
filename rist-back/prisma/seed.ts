import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { v4 as uuid } from 'uuid';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Sembrando datos de prueba...\n');

  // ─── 1. Tenant: Grucoaweb ──────────────────────────
  const grucoaweb = await prisma.tenant.upsert({
    where: { slug: 'grucoaweb' },
    update: {},
    create: {
      name: 'Grucoaweb',
      slug: 'grucoaweb',
      phone: '593999099099',
      token: `rist_${uuid().replace(/-/g, '')}`,
      plan: 'pro',
      active: true,
    },
  });
  console.log(`✅ Tenant: ${grucoaweb.name} (token: ${grucoaweb.token})`);

  // ─── 2. Usuarios ──────────────────────────────────
  const adminPass = await bcrypt.hash('admin123', 12);
  const clientPass = await bcrypt.hash('cliente123', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@rist.ec' },
    update: {},
    create: {
      email: 'admin@rist.ec',
      password: adminPass,
      name: 'RIST Admin',
      role: Role.ADMIN,
      tenantId: grucoaweb.id,
    },
  });
  console.log(`✅ Admin: ${admin.email}`);

  const cliente = await prisma.user.upsert({
    where: { email: 'grucoaweb@ejemplo.com' },
    update: {},
    create: {
      email: 'grucoaweb@ejemplo.com',
      password: clientPass,
      name: 'Cliente Grucoaweb',
      role: Role.CLIENT,
      tenantId: grucoaweb.id,
    },
  });
  console.log(`✅ Cliente: ${cliente.email}`);

  // ─── 3. Productos con modelos ─────────────────────
  const productosData = [
    {
      name: 'Triciclo',
      slug: 'triciclo',
      order: 1,
      models: [
        { name: 'S5', price: 350, cashPrice: 320, creditPrice: 380, stock: 15, order: 1 },
        { name: 'S7', price: 450, cashPrice: 420, creditPrice: 490, stock: 8, order: 2 },
        { name: 'S7 Pro', price: 550, cashPrice: 510, creditPrice: 590, stock: 5, order: 3 },
        { name: 'Plegable', price: 480, cashPrice: 450, creditPrice: 520, stock: 3, order: 4 },
      ],
    },
    {
      name: 'Camilla',
      slug: 'camilla',
      order: 2,
      models: [
        { name: 'Básica', price: 180, cashPrice: 160, creditPrice: 200, stock: 20, order: 1 },
        { name: 'Plegable', price: 250, cashPrice: 230, creditPrice: 270, stock: 12, order: 2 },
        { name: 'Hidráulica', price: 450, cashPrice: 420, creditPrice: 490, stock: 6, order: 3 },
      ],
    },
    {
      name: 'Tractor',
      slug: 'tractor',
      order: 3,
      models: [
        { name: 'Mini 12HP', price: 2800, cashPrice: 2600, creditPrice: 3100, stock: 4, order: 1 },
        { name: '18HP', price: 3500, cashPrice: 3200, creditPrice: 3800, stock: 3, order: 2 },
        { name: '25HP 4x4', price: 5500, cashPrice: 5000, creditPrice: 6000, stock: 2, order: 3 },
      ],
    },
    {
      name: 'Motoguadaña',
      slug: 'motoguadana',
      order: 4,
      models: [
        { name: '43cc', price: 150, cashPrice: 135, creditPrice: 170, stock: 25, order: 1 },
        { name: '52cc Pro', price: 220, cashPrice: 200, creditPrice: 245, stock: 15, order: 2 },
      ],
    },
    {
      name: 'Bomba de Agua',
      slug: 'bomba-agua',
      order: 5,
      models: [
        { name: '2 pulgadas', price: 180, cashPrice: 165, creditPrice: 200, stock: 10, order: 1 },
        { name: '3 pulgadas', price: 280, cashPrice: 260, creditPrice: 310, stock: 7, order: 2 },
      ],
    },
  ];

  for (const p of productosData) {
    const product = await prisma.product.upsert({
      where: { tenantId_slug: { tenantId: grucoaweb.id, slug: p.slug } },
      update: {},
      create: {
        tenantId: grucoaweb.id,
        name: p.name,
        slug: p.slug,
        order: p.order,
      },
    });

    for (const m of p.models) {
      await prisma.productModel.upsert({
        where: { productId_name: { productId: product.id, name: m.name } },
        update: {},
        create: {
          productId: product.id,
          name: m.name,
          price: m.price,
          cashPrice: m.cashPrice,
          creditPrice: m.creditPrice,
          stock: m.stock,
          order: m.order,
        },
      });
    }
    console.log(`✅ Producto: ${p.name} (${p.models.length} modelos)`);
  }

  // ─── 4. Plantillas de mensajes ────────────────────
  const templates = [
    { step: 'greeting', content: 'Hola! Bienvenido a Grucoaweb. Tenemos la mejor maquinaria agrícola del Ecuador. ¿De qué ciudad nos escribe?', order: 0 },
    { step: 'greeting', content: 'Buenas! Gracias por comunicarse con Grucoaweb. ¿De qué ciudad nos contacta?', order: 1 },
    { step: 'city', content: 'Perfecto, {ciudad}! Le comento que hacemos envíos a todo el país. ¿Qué producto le interesa?', order: 0 },
    { step: 'package', content: 'Le muestro nuestro catálogo de {producto}. ¿Para qué uso lo necesita?', order: 0 },
    { step: 'use', content: 'Excelente, para ese uso le recomiendo el modelo {modelo}. Le comparto los precios:', order: 0 },
    { step: 'price', content: 'Los precios de {producto}:\n{precios}\n\n¿Le gustaría separar uno? Podemos coordinar una llamada para darle más detalles.', order: 0 },
    { step: 'close', content: 'Le puedo agendar una llamada con nuestro asesor. ¿Qué horario le conviene?', order: 0 },
    { step: 'levanta', content: 'Hola! Le escribo de Grucoaweb. Hace un tiempo nos consultó por {producto}. Tenemos nuevas promociones que le pueden interesar. ¿Le comparto?', order: 0 },
    { step: 'levanta', content: 'Buenas! Soy de Grucoaweb. Recuerdo que estaba interesado en {producto}. Tenemos stock disponible y precios especiales. ¿Le interesa?', order: 1 },
  ];

  for (const t of templates) {
    await prisma.template.create({
      data: { tenantId: grucoaweb.id, ...t },
    });
  }
  console.log(`✅ Plantillas: ${templates.length} mensajes`);

  // ─── 5. Reglas del asistente ──────────────────────
  const rules = [
    { key: 'no_regreeting', value: 'No re-saludar a clientes ya contactados. Si ya tiene conversación previa, continuar desde donde quedó.' },
    { key: 'city_first', value: 'Siempre preguntar la ciudad antes de mostrar productos. Necesitamos saber para calcular envío.' },
    { key: 'no_disculpe', value: 'No usar "disculpe la molestia" ni frases que sugieran que estamos molestando al cliente.' },
    { key: 'business_hours_only', value: 'Solo enviar mensajes proactivos dentro del horario de atención. Respuestas a mensajes del cliente sí se permiten fuera de horario.' },
    { key: 'max_levanta_3', value: 'Máximo 3 intentos de levanta muertos por contacto. Después marcarlo como muerto definitivo.' },
    { key: 'no_cold_messages', value: 'Nunca enviar mensajes a números que no nos han escrito primero.' },
  ];

  for (const r of rules) {
    await prisma.rule.upsert({
      where: { tenantId_key: { tenantId: grucoaweb.id, key: r.key } },
      update: {},
      create: { tenantId: grucoaweb.id, ...r },
    });
  }
  console.log(`✅ Reglas: ${rules.length}`);

  // ─── 6. Horarios de atención ──────────────────────
  const horarios = [
    // Cuenca: Lunes a Viernes 9:00-18:30, Sábado 9:00-14:00
    { location: 'Cuenca', dayOfWeek: 1, openTime: '09:00', closeTime: '18:30' },
    { location: 'Cuenca', dayOfWeek: 2, openTime: '09:00', closeTime: '18:30' },
    { location: 'Cuenca', dayOfWeek: 3, openTime: '09:00', closeTime: '18:30' },
    { location: 'Cuenca', dayOfWeek: 4, openTime: '09:00', closeTime: '18:30' },
    { location: 'Cuenca', dayOfWeek: 5, openTime: '09:00', closeTime: '18:30' },
    { location: 'Cuenca', dayOfWeek: 6, openTime: '09:00', closeTime: '14:00' },
    // Quito: Lunes a Viernes 8:30-17:30
    { location: 'Quito', dayOfWeek: 1, openTime: '08:30', closeTime: '17:30' },
    { location: 'Quito', dayOfWeek: 2, openTime: '08:30', closeTime: '17:30' },
    { location: 'Quito', dayOfWeek: 3, openTime: '08:30', closeTime: '17:30' },
    { location: 'Quito', dayOfWeek: 4, openTime: '08:30', closeTime: '17:30' },
    { location: 'Quito', dayOfWeek: 5, openTime: '08:30', closeTime: '17:30' },
  ];

  for (const h of horarios) {
    await prisma.businessHours.upsert({
      where: {
        tenantId_location_dayOfWeek: {
          tenantId: grucoaweb.id,
          location: h.location,
          dayOfWeek: h.dayOfWeek,
        },
      },
      update: {},
      create: { tenantId: grucoaweb.id, ...h },
    });
  }
  console.log(`✅ Horarios: ${horarios.length} turnos`);

  // ─── 7. Contactos de prueba ───────────────────────
  const contactos = [
    { name: 'María López', phone: '593987654321', product: 'Triciclo', city: 'Quito', step: 'price', status: 'hot', welcomed: true },
    { name: 'Carlos Mendoza', phone: '593976543210', product: 'Tractor', city: 'Ambato', step: 'package', status: 'attending', welcomed: true },
    { name: 'Ana Guzmán', phone: '593965432109', product: 'Camilla', city: 'Cuenca', step: 'greeting', status: 'new', welcomed: false },
    { name: 'Pedro Ortiz', phone: '593954321098', product: 'Triciclo', city: 'Guayaquil', step: 'close', status: 'hot', welcomed: true, source: 'ad', adProduct: 'Triciclo' },
    { name: 'Rosa Benítez', product: 'Motoguadaña', city: 'Loja', step: 'city', status: 'dead', welcomed: true, lmCount: 1 },
    { name: 'Luis Paredes', phone: '593932109876', product: 'Bomba de Agua', city: 'Riobamba', step: 'price', status: 'closed', welcomed: true },
    { name: 'Sofía Castillo', product: 'Triciclo', status: 'new', welcomed: false, source: 'ad', adProduct: 'Triciclo S5' },
    { name: 'Diego Ramírez', phone: '593921098765', product: 'Tractor', city: 'Cuenca', step: 'use', status: 'attending', welcomed: true },
  ];

  for (const c of contactos) {
    await prisma.contact.upsert({
      where: { tenantId_name: { tenantId: grucoaweb.id, name: c.name } },
      update: {},
      create: {
        tenantId: grucoaweb.id,
        ...c,
        lastIncoming: new Date(Date.now() - Math.random() * 7 * 86400000), // Últimos 7 días
      },
    });
  }
  console.log(`✅ Contactos: ${contactos.length}`);

  // ─── 8. Métricas de ejemplo ───────────────────────
  const metricTypes = ['nuevo', 'respondido', 'caliente', 'contesto', 'levanta', 'cita'];
  const productos = ['Triciclo', 'Camilla', 'Tractor', 'Motoguadaña', 'Bomba de Agua'];

  for (let d = 6; d >= 0; d--) {
    const date = new Date();
    date.setDate(date.getDate() - d);

    const count = 3 + Math.floor(Math.random() * 8);
    for (let i = 0; i < count; i++) {
      const type = metricTypes[Math.floor(Math.random() * metricTypes.length)];
      const product = productos[Math.floor(Math.random() * productos.length)];
      const hour = 8 + Math.floor(Math.random() * 10);
      const min = Math.floor(Math.random() * 60);
      const eventDate = new Date(date);
      eventDate.setHours(hour, min, 0, 0);

      await prisma.metricEvent.create({
        data: {
          tenantId: grucoaweb.id,
          type,
          product,
          contactName: contactos[Math.floor(Math.random() * contactos.length)].name,
          createdAt: eventDate,
        },
      });
    }
  }
  console.log(`✅ Métricas: 7 días de datos`);

  // ─── 9. Promoción activa ──────────────────────────
  await prisma.promotion.create({
    data: {
      tenantId: grucoaweb.id,
      name: 'Navidad 2026',
      content: 'Aprovecha nuestros precios especiales de Navidad! Triciclos desde $320 y envío gratis a todo el Ecuador.',
      active: true,
      startsAt: new Date('2026-12-01'),
      endsAt: new Date('2026-12-31'),
    },
  });
  console.log(`✅ Promoción: Navidad 2026`);

  // ─── 10. Citas de ejemplo ─────────────────────────
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(10, 0, 0, 0);

  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 5);
  nextWeek.setHours(15, 0, 0, 0);

  await prisma.appointment.createMany({
    data: [
      {
        tenantId: grucoaweb.id,
        contactName: 'María López',
        date: tomorrow,
        location: 'Quito',
        product: 'Triciclo',
        status: 'confirmed',
        notes: 'Interesada en el S7 Pro, ya vio precios',
      },
      {
        tenantId: grucoaweb.id,
        contactName: 'Pedro Ortiz',
        date: nextWeek,
        location: 'Guayaquil',
        product: 'Triciclo',
        status: 'scheduled',
        notes: 'Quiere el S5, pago en efectivo',
      },
    ],
  });
  console.log(`✅ Citas: 2 agendadas`);

  console.log('\n🎉 Seed completado! Datos de prueba de Grucoaweb listos.');
  console.log(`\n📋 Credenciales de prueba:`);
  console.log(`   Admin:   admin@rist.ec / admin123`);
  console.log(`   Cliente: grucoaweb@ejemplo.com / cliente123`);
  console.log(`   Token extensión: ${grucoaweb.token}`);
}

main()
  .catch((e) => {
    console.error('❌ Error en seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
