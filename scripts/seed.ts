import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/society-management";

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log("Connected to MongoDB");

  const db = mongoose.connection.db!;

  await db.collection("users").deleteMany({});
  await db.collection("societies").deleteMany({});
  await db.collection("notices").deleteMany({});
  await db.collection("complaints").deleteMany({});
  await db.collection("maintenancebills").deleteMany({});
  await db.collection("staffs").deleteMany({});

  const password = await bcrypt.hash("Admin@123", 12);

  const superAdmin = await db.collection("users").insertOne({
    name: "Super Admin",
    email: "admin@societypro.com",
    password,
    phone: "+91 9876543210",
    role: "super_admin",
    isActive: true,
    preferredLanguage: "en",
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const society = await db.collection("societies").insertOne({
    name: "Green Valley Residency",
    address: "Plot 42, Sector 15, Vashi",
    city: "Navi Mumbai",
    state: "Maharashtra",
    pincode: "400703",
    totalFlats: 120,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const societyAdmin = await db.collection("users").insertOne({
    name: "Rajesh Patil",
    email: "rajesh@greenvalley.com",
    password,
    phone: "+91 9876543211",
    role: "society_admin",
    societyId: society.insertedId,
    isActive: true,
    preferredLanguage: "mr",
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  await db.collection("societies").updateOne(
    { _id: society.insertedId },
    { $set: { adminId: societyAdmin.insertedId } }
  );

  const memberNames = [
    { name: "Amit Sharma", flat: "A-101", email: "amit@example.com", phone: "+91 9876543212" },
    { name: "Priya Deshmukh", flat: "A-102", email: "priya@example.com", phone: "+91 9876543213" },
    { name: "Suresh Kulkarni", flat: "B-201", email: "suresh@example.com", phone: "+91 9876543214" },
    { name: "Anita Joshi", flat: "B-202", email: "anita@example.com", phone: "+91 9876543215" },
    { name: "Vikram Pawar", flat: "C-301", email: "vikram@example.com", phone: "+91 9876543216" },
  ];

  const memberIds: mongoose.Types.ObjectId[] = [];
  for (const m of memberNames) {
    const result = await db.collection("users").insertOne({
      name: m.name,
      email: m.email,
      password,
      phone: m.phone,
      role: "member",
      societyId: society.insertedId,
      flatNumber: m.flat,
      isActive: true,
      preferredLanguage: "en",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    memberIds.push(result.insertedId as unknown as mongoose.Types.ObjectId);
  }

  await db.collection("staffs").insertMany([
    { name: "Ramesh Gupta", phone: "+91 9876000001", role: "security", societyId: society.insertedId, salary: 15000, joiningDate: new Date("2024-01-15"), isActive: true, createdAt: new Date(), updatedAt: new Date() },
    { name: "Lakshmi Bai", phone: "+91 9876000002", role: "cleaner", societyId: society.insertedId, salary: 12000, joiningDate: new Date("2024-03-01"), isActive: true, createdAt: new Date(), updatedAt: new Date() },
    { name: "Mohan Yadav", phone: "+91 9876000003", role: "gardener", societyId: society.insertedId, salary: 10000, joiningDate: new Date("2024-06-10"), isActive: true, createdAt: new Date(), updatedAt: new Date() },
  ]);

  await db.collection("notices").insertMany([
    {
      title: "Annual General Meeting",
      content: "The Annual General Meeting for Green Valley Residency will be held on 20th April 2026 at 6:00 PM in the community hall. All members are requested to attend.",
      category: "event",
      societyId: society.insertedId,
      createdBy: societyAdmin.insertedId,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      title: "Water Tank Cleaning",
      content: "Water tank cleaning will be done on 12th April. Water supply will be interrupted from 10 AM to 4 PM. Please store water accordingly.",
      category: "maintenance",
      societyId: society.insertedId,
      createdBy: societyAdmin.insertedId,
      isActive: true,
      createdAt: new Date(Date.now() - 86400000),
      updatedAt: new Date(Date.now() - 86400000),
    },
    {
      title: "Parking Rules Update",
      content: "Effective immediately, all vehicles must be parked in designated spots only. Visitors must register at the gate. Unauthorized vehicles will be towed.",
      category: "general",
      societyId: society.insertedId,
      createdBy: societyAdmin.insertedId,
      isActive: true,
      createdAt: new Date(Date.now() - 172800000),
      updatedAt: new Date(Date.now() - 172800000),
    },
  ]);

  await db.collection("complaints").insertMany([
    {
      title: "Water Leakage in B-Block",
      description: "There is a water leakage from the overhead tank affecting flats B-201 and B-202. Needs immediate attention.",
      category: "maintenance",
      status: "open",
      priority: "high",
      societyId: society.insertedId,
      createdBy: memberIds[2],
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      title: "Noisy Construction",
      description: "Flat C-305 is doing renovation work beyond 8 PM which is against society rules.",
      category: "noise",
      status: "in_progress",
      priority: "medium",
      societyId: society.insertedId,
      createdBy: memberIds[4],
      createdAt: new Date(Date.now() - 86400000),
      updatedAt: new Date(Date.now() - 86400000),
    },
  ]);

  const months = [1, 2, 3];
  for (const month of months) {
    for (let i = 0; i < memberNames.length; i++) {
      const isPaid = month < 3;
      await db.collection("maintenancebills").insertOne({
        societyId: society.insertedId,
        memberId: memberIds[i],
        flatNumber: memberNames[i].flat,
        amount: 3500,
        month,
        year: 2026,
        dueDate: new Date(2026, month - 1, 10),
        status: isPaid ? "paid" : "pending",
        paidAt: isPaid ? new Date(2026, month - 1, 8) : undefined,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }
  }

  console.log("\nSeed data created successfully!");
  console.log("\nLogin credentials (password: Admin@123 for all):");
  console.log(`  Super Admin: admin@societypro.com`);
  console.log(`  Society Admin: rajesh@greenvalley.com`);
  console.log(`  Member: amit@example.com`);
  console.log(`\nSuper Admin ID: ${superAdmin.insertedId}`);

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
