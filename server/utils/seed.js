const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const User = require('../models/User');
const Category = require('../models/Category');
const Supplier = require('../models/Supplier');
const Product = require('../models/Product');
const Sale = require('../models/Sale');
const SaleItem = require('../models/SaleItem');
const StockMovement = require('../models/StockMovement');
const Purchase = require('../models/Purchase');

const PREDEFINED_CATEGORIES = [
  { name: 'Electrical Wires', description: 'FR, FRLS, and ZHFR copper house wiring coils', icon: 'Cable', color: '#06b6d4' },
  { name: 'Cables', description: 'Armoured, multicore, submersible, and flexible power cables', icon: 'GitCommitHorizontal', color: '#0ea5e9' },
  { name: 'LED Lights', description: 'LED panels, battens, flood lights, and strip lighting', icon: 'Sun', color: '#f59e0b' },
  { name: 'Bulbs', description: 'LED bulbs, smart lamps, halogen, and CFL lamps', icon: 'Lightbulb', color: '#fbbf24' },
  { name: 'Ceiling Fans', description: 'BLDC, energy-saving, decorative, and high-speed ceiling fans', icon: 'Fan', color: '#8b5cf6' },
  { name: 'Exhaust Fans', description: 'Ventilation, bathroom, kitchen, and industrial exhaust fans', icon: 'Wind', color: '#a78bfa' },
  { name: 'Switches', description: 'Modular, bell-push, dimmer, and power switches', icon: 'ToggleRight', color: '#14b8a6' },
  { name: 'Sockets', description: '6A, 16A, USB, and universal modular wall sockets', icon: 'Plug', color: '#22d3ee' },
  { name: 'MCB', description: 'Miniature circuit breakers, RCCBs, and isolators', icon: 'ShieldCheck', color: '#f97316' },
  { name: 'Distribution Boards', description: 'SPN, TPN, metal-clad, and double-door DB boxes', icon: 'LayoutGrid', color: '#fb923c' },
  { name: 'Electrical Pipes', description: 'Rigid PVC pipes and medium/heavy duty wiring pipes', icon: 'Minus', color: '#64748b' },
  { name: 'Conduits', description: 'Flexible corrugated conduits, bends, couplers, and glands', icon: 'Waves', color: '#38bdf8' },
  { name: 'Extension Boards', description: 'Surge-protected power strips and spike guards', icon: 'PlugZap', color: '#ec4899' },
  { name: 'Plugs', description: '2-pin, 3-pin, industrial, and multi-plug adapters', icon: 'Zap', color: '#eab308' },
  { name: 'Holders', description: 'Batten, pendant, angle, and porcelain lamp holders', icon: 'LampCeiling', color: '#c084fc' },
  { name: 'Electrical Accessories', description: 'Insulation tape, cable ties, lugs, clips, and junction boxes', icon: 'Wrench', color: '#10b981' },
  { name: 'Other Products', description: 'Meters, testers, stabilizers, bells, and miscellaneous items', icon: 'Package', color: '#94a3b8' },
];

const seedDatabase = async () => {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/palanisammy_electricals';
  await mongoose.connect(uri);
  console.log(`Connected to ${uri}`);

  const shouldReset = process.argv.includes('--reset');
  if (shouldReset) {
    console.log('Resetting existing collections...');
    await Promise.all([
      User.deleteMany({}),
      Category.deleteMany({}),
      Supplier.deleteMany({}),
      Product.deleteMany({}),
      Sale.deleteMany({}),
      SaleItem.deleteMany({}),
      StockMovement.deleteMany({}),
      Purchase.deleteMany({}),
    ]);
  }

  // 1. Seed Users
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@palanisammy.com';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@123';
  const staffEmail = process.env.SEED_STAFF_EMAIL || 'staff@palanisammy.com';
  const staffPassword = process.env.SEED_STAFF_PASSWORD || 'Staff@123';

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: 'Palanisammy R.',
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
      phone: '+91 98422 10001',
      permissions: {
        canManageProducts: true,
        canManageCategories: true,
        canManageStock: true,
        canManageSales: true,
        canManageSuppliers: true,
        canViewReports: true,
      },
    });
    console.log(`Created Admin user: ${adminEmail}`);
  }

  let staff = await User.findOne({ email: staffEmail });
  if (!staff) {
    staff = await User.create({
      name: 'Karthik M.',
      email: staffEmail,
      password: staffPassword,
      role: 'staff',
      phone: '+91 98422 10002',
      permissions: {
        canManageProducts: true,
        canManageCategories: false,
        canManageStock: true,
        canManageSales: true,
        canManageSuppliers: false,
        canViewReports: true,
      },
    });
    console.log(`Created Staff user: ${staffEmail}`);
  }

  // 2. Seed Categories (all 17 predefined)
  const categoryMap = {};
  for (const cat of PREDEFINED_CATEGORIES) {
    let existing = await Category.findOne({ name: cat.name });
    if (!existing) {
      existing = await Category.create(cat);
    }
    categoryMap[cat.name] = existing;
  }
  console.log(`Ensured ${Object.keys(categoryMap).length} categories.`);

  // Only seed sample suppliers/products/sales/purchases if Products collection is empty
  const existingProductCount = await Product.countDocuments();
  if (existingProductCount > 0 && !shouldReset) {
    console.log('Products already exist. Skipping sample catalog/transactions seed (use --reset to rebuild).');
    await mongoose.disconnect();
    return;
  }

  // 3. Seed Suppliers
  const suppliers = await Supplier.insertMany([
    {
      name: 'Suresh Kumar',
      companyName: 'Havells Authorized Distribution',
      phone: '+91 98401 44510',
      email: 'orders@havellsdist.in',
      address: '142 Avinashi Road, Peelamedu, Coimbatore - 641004',
      gstNumber: '33AABCH1234F1Z5',
      notes: 'Primary supplier for MCBs, fans, LED panels, and switchgear.',
    },
    {
      name: 'Ramesh Babu',
      companyName: 'Finolex Wires & Cables Depot',
      phone: '+91 98940 77821',
      email: 'sales@finolexdepot.in',
      address: '78 Cross Cut Road, Gandhipuram, Coimbatore - 641012',
      gstNumber: '33AABCF5678G1Z9',
      notes: 'FR/FRLS copper house wire coils and armoured cables.',
    },
    {
      name: 'Meenakshi Sundaram',
      companyName: 'Anchor by Panasonic Trade Hub',
      phone: '+91 94431 22980',
      email: 'trade@anchortrade.in',
      address: '29 Raja Street, Town Hall, Coimbatore - 641001',
      gstNumber: '33AABCA9012H1Z3',
      notes: 'Roma/Penta modular switches, sockets, holders, and plugs.',
    },
    {
      name: 'Vigneshwaran T.',
      companyName: 'Crompton & Philips Lighting Agency',
      phone: '+91 97890 66314',
      email: 'billing@cplighting.in',
      address: '55 Mettupalayam Road, Saibaba Colony, Coimbatore - 641011',
      gstNumber: '33AABCC3456J1Z7',
      notes: 'LED bulbs, battens, ceiling fans, and exhaust fans.',
    },
    {
      name: 'Anand Raj',
      companyName: 'Supreme Conduits & Electricals',
      phone: '+91 96009 88123',
      email: 'dispatch@supremeconduits.in',
      address: '19 Industrial Estate, Erode - 638002',
      gstNumber: '33AABCS7890K1Z1',
      notes: 'PVC rigid pipes, flexible conduits, junction boxes, and accessories.',
    },
  ]);

  const [havellsSup, finolexSup, anchorSup, lightingSup, supremeSup] = suppliers;

  // 4. Seed Products
  const sampleProducts = [
    {
      sku: 'WR-FIN-15R', name: 'Finolex 1.5 sq mm FR Copper Wire (Red)', category: categoryMap['Electrical Wires']._id,
      brand: 'Finolex', modelNumber: 'FLX-FR-1.5-R', description: 'Flame retardant PVC insulated industrial copper wire, 90m coil.',
      purchasePrice: 1320, sellingPrice: 1580, quantity: 42, minStockLevel: 10, unit: 'coil', supplier: finolexSup._id,
    },
    {
      sku: 'WR-FIN-25B', name: 'Finolex 2.5 sq mm FRLS Copper Wire (Black)', category: categoryMap['Electrical Wires']._id,
      brand: 'Finolex', modelNumber: 'FLX-FRLS-2.5-B', description: 'Heavy-duty FRLS house wiring coil suitable for AC and power points, 90m.',
      purchasePrice: 2080, sellingPrice: 2450, quantity: 8, minStockLevel: 10, unit: 'coil', supplier: finolexSup._id,
    },
    {
      sku: 'CB-POL-4C', name: 'Polycab 4 sq mm 3-Core Submersible Cable', category: categoryMap['Cables']._id,
      brand: 'Polycab', modelNumber: 'PLY-SUB-4X3', description: 'Flat 3-core waterproof submersible pump cable.',
      purchasePrice: 142, sellingPrice: 178, quantity: 260, minStockLevel: 50, unit: 'meter', supplier: finolexSup._id,
    },
    {
      sku: 'LD-HAV-20W', name: 'Havells 20W Trim LED Batten (Cool White)', category: categoryMap['LED Lights']._id,
      brand: 'Havells', modelNumber: 'HAV-BT-20CW', description: '4ft sleek energy-efficient polycarbonate LED tube batten, 6500K.',
      purchasePrice: 195, sellingPrice: 290, quantity: 64, minStockLevel: 15, unit: 'piece', supplier: havellsSup._id,
    },
    {
      sku: 'LD-PHL-12P', name: 'Philips 12W Slim Recessed LED Panel Light', category: categoryMap['LED Lights']._id,
      brand: 'Philips', modelNumber: 'PHL-PNL-12R', description: 'Round ultra-slim false ceiling downlight with surge protection.',
      purchasePrice: 310, sellingPrice: 440, quantity: 5, minStockLevel: 12, unit: 'piece', supplier: lightingSup._id,
    },
    {
      sku: 'BL-PHL-09W', name: 'Philips 9W Ace Saver LED Bulb (B22)', category: categoryMap['Bulbs']._id,
      brand: 'Philips', modelNumber: 'PHL-ACE-9W', description: 'Bright cool daylight LED bulb with 900 lumens output.',
      purchasePrice: 68, sellingPrice: 99, quantity: 140, minStockLevel: 30, unit: 'piece', supplier: lightingSup._id,
    },
    {
      sku: 'CF-CRM-BLD', name: 'Crompton Energion HS BLDC Ceiling Fan 1200mm', category: categoryMap['Ceiling Fans']._id,
      brand: 'Crompton', modelNumber: 'CRM-BLDC-1200', description: '28W 5-star rated brushless DC ceiling fan with remote control.',
      purchasePrice: 2450, sellingPrice: 3190, quantity: 14, minStockLevel: 6, unit: 'piece', supplier: lightingSup._id,
    },
    {
      sku: 'CF-HAV-STE', name: 'Havells Stealth Air Ceiling Fan 1200mm', category: categoryMap['Ceiling Fans']._id,
      brand: 'Havells', modelNumber: 'HAV-STH-1200', description: 'Silent operation premium dust-resistant ceiling fan.',
      purchasePrice: 3250, sellingPrice: 4150, quantity: 0, minStockLevel: 4, unit: 'piece', supplier: havellsSup._id,
    },
    {
      sku: 'EF-USHA-150', name: 'Usha Crisp Air 150mm Exhaust Fan', category: categoryMap['Exhaust Fans']._id,
      brand: 'Usha', modelNumber: 'USH-CA-150', description: 'Low-noise bathroom and kitchen ventilation fan with shutter.',
      purchasePrice: 920, sellingPrice: 1250, quantity: 18, minStockLevel: 5, unit: 'piece', supplier: lightingSup._id,
    },
    {
      sku: 'SW-ANC-06A', name: 'Anchor Roma Classic 6A 1-Way Modular Switch', category: categoryMap['Switches']._id,
      brand: 'Anchor', modelNumber: 'ANC-RM-21011', description: 'Flame-retardant polycarbonate smooth-click modular switch.',
      purchasePrice: 21, sellingPrice: 34, quantity: 320, minStockLevel: 60, unit: 'piece', supplier: anchorSup._id,
    },
    {
      sku: 'SK-ANC-16A', name: 'Anchor Roma 16A 3-Pin Heavy Socket with Shutter', category: categoryMap['Sockets']._id,
      brand: 'Anchor', modelNumber: 'ANC-RM-21106', description: 'Child-safe heavy power socket for geysers and microwaves.',
      purchasePrice: 96, sellingPrice: 145, quantity: 78, minStockLevel: 20, unit: 'piece', supplier: anchorSup._id,
    },
    {
      sku: 'MCB-LEG-C32', name: 'Legrand RX3 32A SP C-Curve MCB', category: categoryMap['MCB']._id,
      brand: 'Legrand', modelNumber: 'LEG-419209', description: '10kA breaking capacity miniature circuit breaker.',
      purchasePrice: 185, sellingPrice: 265, quantity: 48, minStockLevel: 15, unit: 'piece', supplier: havellsSup._id,
    },
    {
      sku: 'MCB-HAV-40R', name: 'Havells 40A Double Pole 30mA RCCB', category: categoryMap['MCB']._id,
      brand: 'Havells', modelNumber: 'HAV-DHDP-40', description: 'Residual current circuit breaker for earth leakage protection.',
      purchasePrice: 1280, sellingPrice: 1690, quantity: 4, minStockLevel: 6, unit: 'piece', supplier: havellsSup._id,
    },
    {
      sku: 'DB-HAV-08W', name: 'Havells 8-Way SPN Double Door DB Box', category: categoryMap['Distribution Boards']._id,
      brand: 'Havells', modelNumber: 'HAV-DB-SPN8', description: 'IP43 powder-coated metal distribution board with busbar.',
      purchasePrice: 1450, sellingPrice: 1950, quantity: 11, minStockLevel: 4, unit: 'piece', supplier: havellsSup._id,
    },
    {
      sku: 'PP-SUP-25M', name: 'Supreme 25mm Heavy Gauge PVC Conduit Pipe', category: categoryMap['Electrical Pipes']._id,
      brand: 'Supreme', modelNumber: 'SUP-PVC-25H', description: '3-meter ISI certified rigid flame-retardant conduit pipe.',
      purchasePrice: 62, sellingPrice: 88, quantity: 180, minStockLevel: 40, unit: 'piece', supplier: supremeSup._id,
    },
    {
      sku: 'CN-SUP-25F', name: 'Flexible Corrugated PVC Conduit 25mm (50m Roll)', category: categoryMap['Conduits']._id,
      brand: 'Supreme', modelNumber: 'SUP-FLX-25', description: 'Crush-resistant flexible electrical conduit roll.',
      purchasePrice: 540, sellingPrice: 720, quantity: 0, minStockLevel: 5, unit: 'roll', supplier: supremeSup._id,
    },
    {
      sku: 'EX-GM-04W', name: 'GM 3060 4-Socket Surge Protector Extension Board', category: categoryMap['Extension Boards']._id,
      brand: 'GM', modelNumber: 'GM-3060-2M', description: 'Universal 4+1 spike guard with master switch and 2m heavy cord.',
      purchasePrice: 360, sellingPrice: 520, quantity: 26, minStockLevel: 8, unit: 'piece', supplier: anchorSup._id,
    },
    {
      sku: 'PL-ANC-16P', name: 'Anchor 16A 3-Pin Heavy Duty Power Plug Top', category: categoryMap['Plugs']._id,
      brand: 'Anchor', modelNumber: 'ANC-PT-16A', description: 'Heat-resistant brass pin 16A top plug.',
      purchasePrice: 48, sellingPrice: 75, quantity: 95, minStockLevel: 20, unit: 'piece', supplier: anchorSup._id,
    },
    {
      sku: 'HL-ANC-B22', name: 'Anchor B22 Skirted Angle Lamp Holder', category: categoryMap['Holders']._id,
      brand: 'Anchor', modelNumber: 'ANC-HL-B22A', description: 'Heavy brass-ring angled batten holder for wall mounting.',
      purchasePrice: 32, sellingPrice: 55, quantity: 112, minStockLevel: 25, unit: 'piece', supplier: anchorSup._id,
    },
    {
      sku: 'AC-STL-TAP', name: 'Steelgrip Flame Retardant Insulation Tape (Box of 20)', category: categoryMap['Electrical Accessories']._id,
      brand: 'Steelgrip', modelNumber: 'STG-PVC-20P', description: 'High-adhesion PVC electrical insulation tape assorted pack.',
      purchasePrice: 185, sellingPrice: 260, quantity: 34, minStockLevel: 10, unit: 'box', supplier: supremeSup._id,
    },
  ];

  const createdProducts = await Product.insertMany(
    sampleProducts.map((p) => ({ ...p, createdBy: admin._id }))
  );

  // Link productsSupplied on suppliers
  for (const sup of suppliers) {
    const supProducts = createdProducts
      .filter((p) => p.supplier && String(p.supplier) === String(sup._id))
      .map((p) => p._id);
    sup.productsSupplied = supProducts;
    await sup.save();
  }

  // 5. Initial stock movements & sample purchase
  const movementDocs = createdProducts.map((p) => ({
    product: p._id,
    productSnapshot: { sku: p.sku, name: p.name, unit: p.unit },
    previousQuantity: 0,
    addedQuantity: p.quantity,
    removedQuantity: 0,
    newQuantity: p.quantity,
    movementType: 'initial',
    referenceType: 'product',
    referenceId: p.sku,
    notes: 'Opening inventory stock',
    performedBy: admin._id,
    movementDate: new Date(Date.now() - 15 * 86400000),
  }));
  await StockMovement.insertMany(movementDocs);

  const wireProduct = createdProducts[0];
  const ledProduct = createdProducts[3];
  const fanProduct = createdProducts[6];
  const switchProduct = createdProducts[9];
  const mcbProduct = createdProducts[11];

  await Purchase.insertMany([
    {
      purchaseNumber: 'PUR-INIT-0001',
      supplier: finolexSup._id,
      supplierSnapshot: { name: finolexSup.name, companyName: finolexSup.companyName, phone: finolexSup.phone },
      items: [
        {
          product: wireProduct._id,
          productSnapshot: { sku: wireProduct.sku, name: wireProduct.name, unit: wireProduct.unit },
          quantity: 25,
          unitCost: wireProduct.purchasePrice,
          totalCost: 25 * wireProduct.purchasePrice,
        },
      ],
      totalAmount: 25 * wireProduct.purchasePrice,
      paymentStatus: 'paid',
      invoiceRef: 'FLX/2026/0841',
      notes: 'Monthly wire stock replenishment',
      purchaseDate: new Date(Date.now() - 9 * 86400000),
      recordedBy: admin._id,
    },
    {
      purchaseNumber: 'PUR-INIT-0002',
      supplier: havellsSup._id,
      supplierSnapshot: { name: havellsSup.name, companyName: havellsSup.companyName, phone: havellsSup.phone },
      items: [
        {
          product: ledProduct._id,
          productSnapshot: { sku: ledProduct.sku, name: ledProduct.name, unit: ledProduct.unit },
          quantity: 40,
          unitCost: ledProduct.purchasePrice,
          totalCost: 40 * ledProduct.purchasePrice,
        },
        {
          product: mcbProduct._id,
          productSnapshot: { sku: mcbProduct.sku, name: mcbProduct.name, unit: mcbProduct.unit },
          quantity: 20,
          unitCost: mcbProduct.purchasePrice,
          totalCost: 20 * mcbProduct.purchasePrice,
        },
      ],
      totalAmount: 40 * ledProduct.purchasePrice + 20 * mcbProduct.purchasePrice,
      paymentStatus: 'paid',
      invoiceRef: 'HAV/2026/1192',
      notes: 'LED battens & MCB bulk order',
      purchaseDate: new Date(Date.now() - 5 * 86400000),
      recordedBy: admin._id,
    },
  ]);

  // 6. Seed historical sales across the last 7 days + today (does not double-decrement current stock since opening qty reflects current)
  const salePlans = [
    {
      daysAgo: 6, customer: 'Sri Murugan Builders', phone: '+91 98421 33410', method: 'bank_transfer', discount: 500,
      lines: [
        { p: wireProduct, qty: 6 },
        { p: mcbProduct, qty: 8 },
        { p: switchProduct, qty: 40 },
      ],
    },
    {
      daysAgo: 4, customer: 'Lakshmi Electrical Works', phone: '+91 94430 88721', method: 'upi', discount: 200,
      lines: [
        { p: ledProduct, qty: 12 },
        { p: fanProduct, qty: 2 },
      ],
    },
    {
      daysAgo: 2, customer: 'Prakash Home Renovation', phone: '+91 97901 11245', method: 'card', discount: 0,
      lines: [
        { p: wireProduct, qty: 3 },
        { p: switchProduct, qty: 25 },
        { p: ledProduct, qty: 6 },
      ],
    },
    {
      daysAgo: 1, customer: 'Arunachalam Contractors', phone: '+91 99440 55678', method: 'upi', discount: 350,
      lines: [
        { p: fanProduct, qty: 3 },
        { p: mcbProduct, qty: 5 },
      ],
    },
    {
      daysAgo: 0, customer: 'Balaji Residence', phone: '+91 98422 76543', method: 'cash', discount: 100,
      lines: [
        { p: ledProduct, qty: 5 },
        { p: switchProduct, qty: 15 },
        { p: createdProducts[5], qty: 10 },
      ],
    },
    {
      daysAgo: 0, customer: 'Walk-in Customer', phone: '', method: 'upi', discount: 0,
      lines: [
        { p: wireProduct, qty: 2 },
        { p: createdProducts[16], qty: 2 },
      ],
    },
  ];

  for (let i = 0; i < salePlans.length; i++) {
    const plan = salePlans[i];
    const saleDate = new Date(Date.now() - plan.daysAgo * 86400000 + i * 600000);
    const invoiceNumber = `INV-SEED-00${i + 1}`;
    const subtotal = plan.lines.reduce((sum, l) => sum + l.qty * l.p.sellingPrice, 0);
    const discountAmount = Math.min(plan.discount, subtotal);
    const totalAmount = Math.max(0, subtotal - discountAmount);

    const sale = await Sale.create({
      invoiceNumber,
      customerName: plan.customer,
      customerPhone: plan.phone,
      subtotal,
      discountType: 'fixed',
      discountValue: discountAmount,
      discountAmount,
      taxPercent: 0,
      taxAmount: 0,
      totalAmount,
      paymentMethod: plan.method,
      paymentStatus: 'paid',
      soldBy: i % 2 === 0 ? admin._id : staff._id,
      saleDate,
      items: [],
    });

    const itemIds = [];
    for (const line of plan.lines) {
      const catDoc = await Category.findById(line.p.category);
      const item = await SaleItem.create({
        sale: sale._id,
        product: line.p._id,
        productSnapshot: {
          sku: line.p.sku,
          name: line.p.name,
          brand: line.p.brand,
          modelNumber: line.p.modelNumber,
          categoryName: catDoc?.name || '',
          unit: line.p.unit,
          purchasePrice: line.p.purchasePrice,
        },
        quantity: line.qty,
        unitPrice: line.p.sellingPrice,
        totalPrice: line.qty * line.p.sellingPrice,
      });
      itemIds.push(item._id);
    }

    sale.items = itemIds;
    await sale.save();
  }

  console.log(`Seeded ${createdProducts.length} products, ${suppliers.length} suppliers, 2 purchases, and ${salePlans.length} sample sales.`);
  console.log('--- Demo Login Credentials ---');
  console.log(`Admin: ${adminEmail} / ${adminPassword}`);
  console.log(`Staff: ${staffEmail} / ${staffPassword}`);

  await mongoose.disconnect();
};

seedDatabase().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});

