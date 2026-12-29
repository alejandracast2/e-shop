import 'dotenv/config';
import { defaultPickup, parsePickup } from './modules/tenancy/pickup';
import * as bcrypt from 'bcrypt';
import { AppDataSource } from './data-source';
import { Tenant } from './modules/tenancy/entities/tenant.entity';
import { Store } from './modules/tenancy/entities/store.entity';
import { StoreSettings } from './modules/tenancy/entities/store-settings.entity';
import { User } from './modules/user/entities/user.entity';
import { Role } from './modules/iam/entities/role.entity';
import { UserRole } from './modules/iam/entities/user-role.entity';
import { Category } from './modules/catalog/entities/category.entity';
import { AttributeDefinition } from './modules/catalog/entities/attribute-definition.entity';
import { AttributeOption } from './modules/catalog/entities/attribute-option.entity';
import { ProductType } from './modules/catalog/entities/product-type.entity';
import { ProductTypeAttribute } from './modules/catalog/entities/product-type-attribute.entity';
import { Product } from './modules/catalog/entities/product.entity';
import { ProductVariant } from './modules/catalog/entities/product-variant.entity';
import { ProductAttributeValue } from './modules/catalog/entities/product-attribute-value.entity';
import { VariantAttributeValue } from './modules/catalog/entities/variant-attribute-value.entity';
import { Warehouse } from './modules/inventory/entities/warehouse.entity';
import { InventoryLevel } from './modules/inventory/entities/inventory-level.entity';
import { InventoryReservation } from './modules/inventory/entities/inventory-reservation.entity';
import { Customer } from './modules/customers/entities/customer.entity';
import { CustomerAddress } from './modules/customers/entities/customer-address.entity';
import { Order } from './modules/orders/entities/order.entity';
import { OrderItem } from './modules/orders/entities/order-item.entity';
import { OrderAddress } from './modules/orders/entities/order-address.entity';
import { PaymentMethod } from './modules/payments/entities/payment-method.entity';
import { PaymentIntent } from './modules/payments/entities/payment-intent.entity';

import type { EntityManager } from 'typeorm';

const categories = {
  aguardiente: 'Aguardiente',
  ron: 'Ron',
  whisky: 'Whisky',
  vodka: 'Vodka',
  tequila: 'Tequila',
  vinos: 'Vinos',
  cervezas: 'Cervezas',
  mezcladores: 'Mezcladores',
};

type Drink = {
  category: keyof typeof categories;
  subcategory: string;
  slug: string;
  brand: string;
  title: string;
  alcohol: number;
  sizes: [ml: number, price: number, stock: number][];
};

// Marcas ficticias. Precios en COP y existencias antes de los pedidos de prueba.
const catalog: Drink[] = [
  {
    category: 'aguardiente',
    subcategory: 'Sin azúcar',
    slug: 'cumbre',
    brand: 'Cumbre',
    title: 'Aguardiente Cumbre sin azúcar',
    alcohol: 29,
    sizes: [
      [750, 59000, 24],
      [375, 32000, 18],
      [1000, 74000, 10],
    ],
  },
  {
    category: 'aguardiente',
    subcategory: 'Tradicional',
    slug: 'valle-azul',
    brand: 'Valle Azul',
    title: 'Aguardiente Valle Azul tradicional',
    alcohol: 24,
    sizes: [[750, 52000, 15]],
  },
  {
    category: 'ron',
    subcategory: 'Añejo',
    slug: 'puerto-oro',
    brand: 'Puerto Oro',
    title: 'Ron Puerto Oro añejo',
    alcohol: 35,
    sizes: [
      [750, 82000, 16],
      [375, 44000, 8],
    ],
  },
  {
    category: 'ron',
    subcategory: 'Blanco',
    slug: 'isla-clara',
    brand: 'Isla Clara',
    title: 'Ron blanco Isla Clara',
    alcohol: 37,
    sizes: [[750, 66000, 12]],
  },
  {
    category: 'whisky',
    subcategory: '12 años',
    slug: 'roble-12',
    brand: 'Roble Norte',
    title: 'Whisky Roble Norte 12 años',
    alcohol: 40,
    sizes: [
      [750, 159000, 6],
      [1000, 199000, 4],
    ],
  },
  {
    category: 'whisky',
    subcategory: 'Reserva',
    slug: 'niebla',
    brand: 'Niebla',
    title: 'Whisky Niebla Reserva',
    alcohol: 40,
    sizes: [[700, 115000, 9]],
  },
  {
    category: 'vodka',
    subcategory: 'Clásico',
    slug: 'glaciar',
    brand: 'Glaciar',
    title: 'Vodka Glaciar clásico',
    alcohol: 40,
    sizes: [
      [750, 72000, 13],
      [375, 39000, 10],
    ],
  },
  {
    category: 'tequila',
    subcategory: 'Reposado',
    slug: 'sol-cobre',
    brand: 'Sol de Cobre',
    title: 'Tequila Sol de Cobre reposado',
    alcohol: 38,
    sizes: [[700, 129000, 7]],
  },
  {
    category: 'vinos',
    subcategory: 'Tintos',
    slug: 'loma-malbec',
    brand: 'Loma Sur',
    title: 'Vino tinto Loma Sur Malbec',
    alcohol: 13,
    sizes: [[750, 48000, 18]],
  },
  {
    category: 'vinos',
    subcategory: 'Blancos',
    slug: 'loma-blanco',
    brand: 'Loma Sur',
    title: 'Vino blanco Loma Sur Chardonnay',
    alcohol: 12,
    sizes: [[750, 45000, 14]],
  },
  {
    category: 'cervezas',
    subcategory: 'Lager',
    slug: 'sabana',
    brand: 'Sabana',
    title: 'Cerveza Sabana Lager',
    alcohol: 5,
    sizes: [
      [330, 4500, 96],
      [500, 6500, 36],
    ],
  },
  {
    category: 'cervezas',
    subcategory: 'IPA',
    slug: 'paramo',
    brand: 'Páramo Alto',
    title: 'Cerveza Páramo Alto IPA',
    alcohol: 6,
    sizes: [[330, 8900, 48]],
  },
  {
    category: 'mezcladores',
    subcategory: 'Agua tónica',
    slug: 'brisa',
    brand: 'Brisa Alta',
    title: 'Agua tónica Brisa Alta',
    alcohol: 0,
    sizes: [
      [300, 4200, 36],
      [1000, 8900, 12],
    ],
  },
  {
    category: 'mezcladores',
    subcategory: 'Sodas',
    slug: 'lima',
    brand: 'Brisa Alta',
    title: 'Soda de lima Brisa Alta',
    alcohol: 0,
    sizes: [[300, 3500, 40]],
  },
];

async function organizeCatalog(db: EntityManager, store: Store) {
  const scope = { tenantId: store.tenantId, storeId: store.id };
  const existing = await db.findBy(Category, scope);
  let created = 0;
  let moved = 0;
  for (const item of catalog) {
    const parent = existing.find((c) => c.slug === item.category && !c.parentId);
    if (!parent) continue;

    const suffix = item.subcategory
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .replace(/\s+/g, '-');
    const slug = item.category + '-' + suffix;
    const children = existing.filter((c) => c.parentId === parent.id);
    let child = children.find(
      (c) => c.slug === slug || c.name.localeCompare(item.subcategory, 'es', { sensitivity: 'base' }) === 0,
    );
    if (!child) {
      if (existing.some((c) => c.slug === slug)) {
        console.warn('Se omitió el slug ya utilizado: ' + slug);
        continue;
      }
      child = await db.save(Category, {
        ...scope,
        parentId: parent.id,
        name: item.subcategory,
        slug,
        position: children.length,
        isActive: true,
      });
      existing.push(child);
      created++;
    }
    if (!child.isActive) continue;
    // Solo reclasifica los productos de muestra que siguen en su categoría original.
    const result = await db.update(
      Product,
      { ...scope, slug: item.slug, categoryId: parent.id },
      { categoryId: child.id },
    );
    moved += result.affected ?? 0;
  }
  console.log(`La Cantina: ${created} subcategorías creadas y ${moved} productos reclasificados.`);
}

const companyName = 'Licorera La Cantina OC';
const storeAddress = {
  address1: 'Calle 5 #12-01', neighborhood: 'Altamira',
  city: 'Floridablanca', state: 'Santander', country: 'CO',
};

async function configureCantina(db: EntityManager, store: Store) {
  const scope = { tenantId: store.tenantId, storeId: store.id };
  const method = await db.findOneBy(PaymentMethod, { ...scope, type: 'nequi' });
  if (!method || method.configJson?.nequiNumber === '3157210552') {
    await db.save(PaymentMethod, {
      ...scope, type: 'nequi', isActive: true, ...method,
      configJson: { whatsappNumber: '3187797061', ...method?.configJson, nequiNumber: '3202738283' },
    });
  }

  const settings = await db.findOneBy(StoreSettings, { storeId: store.id });
  if (!settings) return;
  const pickup = parsePickup(settings.checkoutSettingsJson?.pickup);
  if (pickup?.address === 'Cll 204 #40-99') {
    settings.checkoutSettingsJson = {
      ...settings.checkoutSettingsJson, pickup: { ...pickup, address: defaultPickup().address },
    };
  }
  settings.brandingJson = { ...settings.brandingJson, companyName, nit: '13957704' };
  await db.save(StoreSettings, settings);
}

async function populate(db: EntityManager) {
  const slug = 'la-cantina';
  // Serializa dos ejecuciones simultáneas sin bloquear otras tiendas.
  await db.query('SELECT pg_advisory_xact_lock(724112)');
  const existingStore = await db.findOneBy(Store, { slug });
  if (existingStore) {
    if (existingStore.addressJson?.address1 === 'Carrera 15 # 80-20') {
      await db.update(Store, existingStore.id, { addressJson: storeAddress });
      await db.update(Warehouse, { storeId: existingStore.id, name: 'Bodega Bogotá' },
        { name: 'Bodega Floridablanca', addressJson: storeAddress });
    }
    await configureCantina(db, existingStore);
    return organizeCatalog(db, existingStore);
  }
  const tenant = await db.save(Tenant, {
    name: companyName,
    status: 'active',
  });
  const tenantId = tenant.id;
  const address = {
    city: 'Bogotá',
    state: 'Bogotá D.C.',
    country: 'CO',
    zip: '110111',
  };
  const store = await db.save(Store, {
    tenantId,
    slug,
    name: 'La Cantina',
    status: 'active',
    currency: 'COP',
    timezone: 'America/Bogota',
    email: 'ventas@lacantina.example',
    addressJson: storeAddress,
  });
  const scope = { tenantId, storeId: store.id };
  await db.save(StoreSettings, {
    ...scope,
    brandingJson: { primaryColor: '#9A4424', logoUrl: '/la_cantina.png' },
    checkoutSettingsJson: { allowGuestCheckout: true },
    paymentSettingsJson: {
      note: 'Consultar los métodos de pago disponibles al finalizar la compra.',
    },
  });

  await configureCantina(db, store);

  for (const [account, name, roleName] of [
    ['admin', 'Administración', 'store_admin'],
    ['owner', 'Propietaria', 'tenant_owner'],
    ['staff', 'Equipo de tienda', 'store_staff'],
    ['platform', 'Plataforma', 'platform_admin'],
  ]) {
    const email = account + '@lacantina.example';
    if (await db.findOneBy(User, { email }))
      throw new Error('El correo ya está registrado: ' + email);
    const user = await db.save(User, {
      email,
      name,
      passwordHash: await bcrypt.hash('admin123', 10),
      isActive: true,
    });
    const role =
      (await db.findOneBy(Role, { name: roleName })) ??
      (await db.save(Role, { name: roleName }));
    await db.save(UserRole, {
      userId: user.id,
      roleId: role.id,
      tenantId: account === 'platform' ? null : tenantId,
      storeId: roleName.startsWith('store_') ? store.id : null,
    });
    if (account === 'owner')
      await db.update(Tenant, tenantId, { ownerUserId: user.id });
  }

  const warehouse = await db.save(Warehouse, {
    ...scope,
    name: 'Bodega Floridablanca',
    addressJson: store.addressJson,
  });
  const type = await db.save(ProductType, { ...scope, name: 'Bebida' });
  const size = await db.save(AttributeDefinition, {
    ...scope,
    code: 'presentacion',
    name: 'Presentación',
    type: 'select',
    isVariantAxis: true,
    isFilterable: true,
  });
  const alcohol = await db.save(AttributeDefinition, {
    ...scope,
    code: 'alcohol',
    name: 'Grado alcohólico',
    type: 'number',
    unit: '% vol.',
    isFilterable: true,
  });
  for (const attr of [size, alcohol]) {
    await db.save(ProductTypeAttribute, {
      productTypeId: type.id,
      attributeDefinitionId: attr.id,
      isVariantAxis: attr.id === size.id,
      isRequired: true,
    });
  }
  const options = new Map<number, string>();
  const volumes = new Set(
    catalog.flatMap((item) => item.sizes.map(([ml]) => ml)),
  );
  for (const ml of [...volumes].sort((a, b) => a - b)) {
    const option = await db.save(AttributeOption, {
      attributeDefinitionId: size.id,
      value: ml + ' ml',
      sortOrder: ml,
    });
    options.set(ml, option.id);
  }
  const variants = new Map<
    string,
    { variant: ProductVariant; title: string; level: InventoryLevel }
  >();
  for (const [position, [key, name]] of Object.entries(categories).entries()) {
    const category = await db.save(Category, {
      ...scope,
      name,
      slug: key,
      position,
      imageUrl: key === 'aguardiente' ? '/aguardiente.webp' : null,
    });
    for (const item of catalog.filter((drink) => drink.category === key)) {
      const product = await db.save(Product, {
        ...scope,
        categoryId: category.id,
        productTypeId: type.id,
        title: item.title,
        brand: item.brand,
        slug: item.slug,
        status: 'active',
        description:
          item.title +
          ' · ' +
          item.alcohol +
          '% vol. · ' +
          item.sizes.map(([ml]) => ml + ' ml').join(' / '),
      });
      await db.save(ProductAttributeValue, {
        productId: product.id,
        attributeDefinitionId: alcohol.id,
        valueNumber: item.alcohol,
      });
      for (const [ml, price, onHand] of item.sizes) {
        const sku = 'LC-' + item.slug.toUpperCase() + '-' + ml;
        const variant = await db.save(ProductVariant, {
          productId: product.id,
          sku,
          price,
          isActive: true,
        });
        await db.save(VariantAttributeValue, {
          variantId: variant.id,
          attributeDefinitionId: size.id,
          valueOptionId: options.get(ml),
        });
        const level = await db.save(InventoryLevel, {
          ...scope,
          warehouseId: warehouse.id,
          variantId: variant.id,
          onHand,
          reserved: 0,
        });
        variants.set(sku, {
          variant,
          title: item.title + ' ' + ml + ' ml',
          level,
        });
      }
    }
  }

  const transfer = await db.save(PaymentMethod, {
    ...scope,
    type: 'bank_transfer',
    isActive: false,
    configJson: {
      bank: 'Banco Demo',
      accountName: 'La Cantina',
      accountNumber: '0000000000',
      instructions: 'Solo para pruebas. No transferir dinero.',
    },
  });
  const cash = await db.save(PaymentMethod, {
    ...scope,
    type: 'cash',
    isActive: false,
    configJson: { instructions: 'Pago en efectivo al retirar.' },
  });
  const orders = [
    {
      fullName: 'Laura Ríos',
      sku: 'LC-CUMBRE-750',
      quantity: 1,
      intent: 'pending',
    },
    {
      fullName: 'Daniel Soto',
      sku: 'LC-SABANA-330',
      quantity: 6,
      intent: 'submitted',
    },
    {
      fullName: 'Ana Mora',
      sku: 'LC-LOMA-MALBEC-750',
      quantity: 2,
      intent: 'confirmed',
    },
    {
      fullName: 'Luis Gil',
      sku: 'LC-GLACIAR-750',
      quantity: 1,
      intent: 'rejected',
    },
  ] as const;
  for (const [i, { fullName, sku, quantity, intent }] of orders.entries()) {
    const line = variants.get(sku);
    if (!line || line.level.onHand - line.level.reserved < quantity)
      throw new Error('Revisar inventario de ' + sku);
    const { variant, title, level } = line;
    const customer = await db.save(Customer, {
      ...scope,
      fullName,
      email: 'cliente' + (i + 1) + '@lacantina.example',
      phone: '+57 300 000 000' + i,
    });
    const addressJson = {
      ...address,
      address1: 'Calle ' + (80 + i) + ' # 10-20',
    };
    await db.save(CustomerAddress, {
      customerId: customer.id,
      ...addressJson,
      label: 'Casa',
      isDefault: true,
    });
    const paid = intent === 'confirmed';
    const cancelled = intent === 'rejected';
    const total = variant.price * quantity;
    const order = await db.save(Order, {
      ...scope,
      orderNumber: 1001 + i,
      customerId: customer.id,
      currency: store.currency,
      status: paid ? 'processing' : cancelled ? 'cancelled' : 'pending_payment',
      paymentStatus: paid ? 'paid' : cancelled ? 'failed' : 'pending',
      fulfillmentStatus: 'unfulfilled',
      subtotalAmount: total,
      totalAmount: total,
      discountAmount: 0,
      shippingAmount: 0,
      taxAmount: 0,
    });
    const orderId = order.id;
    await db.save(OrderItem, {
      orderId,
      variantId: variant.id,
      skuSnapshot: sku,
      titleSnapshot: title,
      quantity,
      unitPrice: variant.price,
      totalPrice: total,
    });
    await db.save(OrderAddress, { orderId, type: 'shipping', addressJson });
    await db.save(PaymentIntent, {
      ...scope,
      orderId,
      methodId: paid ? cash.id : transfer.id,
      status: intent,
      amount: total,
      currency: store.currency,
      referenceCode: 'LC-' + order.orderNumber,
    });
    if (cancelled) continue;
    if (paid) level.onHand -= quantity;
    else {
      level.reserved += quantity;
      await db.save(InventoryReservation, {
        ...scope,
        orderId,
        warehouseId: warehouse.id,
        variantId: variant.id,
        quantity,
      });
    }
    await db.save(InventoryLevel, level);
  }
  await organizeCatalog(db, store);
  console.log(
    'La Cantina: ' +
      catalog.length +
      ' productos, ' +
      variants.size +
      ' variantes y ' +
      orders.length +
      ' pedidos.',
  );
}

async function seed() {
  if (process.env.NODE_ENV === 'production')
    throw new Error('Datos de demostración solo para desarrollo.');
  await AppDataSource.initialize();
  try {
    await AppDataSource.transaction(populate);
  } finally {
    await AppDataSource.destroy();
  }
}
seed().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
