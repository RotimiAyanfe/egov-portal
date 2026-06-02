const express = require("express");
const cors = require("cors");
const { v4: uuidv4 } = require("uuid");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const mongoose = require("mongoose");

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || "egov_secret_key_2024";
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/egov_portal";

// ─── Core Middleware ──────────────────────────────────────────────────────────
app.use(cors({ origin: "http://localhost:3000", credentials: true }));
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
if (!fs.existsSync("uploads")) fs.mkdirSync("uploads", { recursive: true });

// ─── Multer File Upload Config ────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});
const fileFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|gif|pdf|doc|docx/;
  if (allowed.test(path.extname(file.originalname).toLowerCase())) cb(null, true);
  else cb(new Error("Only images, PDFs, and documents are allowed"));
};
const upload = multer({ storage, fileFilter, limits: { fileSize: 10 * 1024 * 1024 } });

// ─── MongoDB Schemas ──────────────────────────────────────────────────────────
const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  role: { type: String, enum: ["citizen", "staff", "admin"], default: "citizen" },
  phone: String,
  address: String,
  department: { type: String, default: "General" },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

const DepartmentSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  description: String,
  head: String,
  email: String,
  phone: String,
  categories: [String],
}, { timestamps: true });

const AttachmentSchema = {
  filename: String, originalName: String, mimetype: String, size: Number, url: String,
};
const CommentSchema = {
  id: String, author: String, authorId: mongoose.Schema.Types.ObjectId,
  role: String, text: String, isPublic: { type: Boolean, default: true },
  timestamp: { type: Date, default: Date.now },
};

const ComplaintSchema = new mongoose.Schema({
  complaintId: { type: String, unique: true },
  trackingId: { type: String, unique: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  category: { type: String, required: true },
  priority: { type: String, enum: ["low", "medium", "high", "critical"], default: "medium" },
  status: { type: String, enum: ["open", "in-progress", "resolved", "closed"], default: "open" },
  citizen: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  citizenName: String, citizenEmail: String, citizenPhone: String, location: String,
  departmentName: String,
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  assignedToName: String,
  attachments: [AttachmentSchema],
  comments: [CommentSchema],
  resolvedAt: Date,
}, { timestamps: true });

const ServiceRequestSchema = new mongoose.Schema({
  requestId: { type: String, unique: true },
  trackingId: { type: String, unique: true },
  service: { type: String, required: true },
  description: String, category: String,
  status: { type: String, enum: ["pending", "processing", "approved", "rejected"], default: "pending" },
  citizen: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  citizenName: String, citizenEmail: String, citizenPhone: String,
  departmentName: String,
  attachments: [AttachmentSchema],
  comments: [CommentSchema],
  estimatedCompletion: Date, completedAt: Date,
}, { timestamps: true });

const NotificationSchema = new mongoose.Schema({
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { type: String, enum: ["complaint_update", "service_update", "assignment", "comment", "general"], default: "general" },
  relatedId: String, relatedType: String,
  isRead: { type: Boolean, default: false },
}, { timestamps: true });

const User = mongoose.model("User", UserSchema);
const Department = mongoose.model("Department", DepartmentSchema);
const Complaint = mongoose.model("Complaint", ComplaintSchema);
const ServiceRequest = mongoose.model("ServiceRequest", ServiceRequestSchema);
const Notification = mongoose.model("Notification", NotificationSchema);

// ─── In-Memory Fallback Store ─────────────────────────────────────────────────
let useMemory = false;
let mem = { users: [], depts: [], complaints: [], srqs: [], notifs: [] };

function initInMemory() {
  useMemory = true;
  const h = (p) => bcrypt.hashSync(p, 10);
  const now = () => new Date().toISOString();
  mem.users = [
    { id: "admin-001", name: "Admin User", email: "admin@gov.ng", password: h("admin123"), role: "admin", department: "All Departments", isActive: true, createdAt: now() },
    { id: "staff-001", name: "Amaka Okonkwo", email: "amaka@gov.ng", password: h("staff123"), role: "staff", department: "Roads & Infrastructure", isActive: true, createdAt: now() },
    { id: "staff-002", name: "Chidi Nwosu", email: "chidi@gov.ng", password: h("staff123"), role: "staff", department: "Water & Sanitation", isActive: true, createdAt: now() },
    { id: "citizen-001", name: "Emeka Johnson", email: "emeka@email.com", password: h("citizen123"), role: "citizen", phone: "+234-801-234-5678", isActive: true, createdAt: now() },
  ];
  mem.depts = [
    { id: "dept-001", name: "Roads & Infrastructure", description: "Manages roads, bridges, public infrastructure", categories: ["Roads & Infrastructure"], head: "Eng. Bola Adewale" },
    { id: "dept-002", name: "Water & Sanitation", description: "Water supply and sewage management", categories: ["Water & Sanitation"], head: "Dr. Ngozi Adeyemi" },
    { id: "dept-003", name: "Waste Management", description: "Refuse collection and environmental sanitation", categories: ["Waste Management"], head: "Mr. Emeka Obi" },
    { id: "dept-004", name: "Electricity & Lighting", description: "Street lights and public electricity", categories: ["Electricity & Lighting"], head: "Engr. Tunde Bakare" },
    { id: "dept-005", name: "Health Services", description: "Public health and hospitals", categories: ["Health Services"], head: "Dr. Fatima Abubakar" },
    { id: "dept-006", name: "Education", description: "Public schools and education services", categories: ["Education"], head: "Prof. Adaeze Okeke" },
  ];
  mem.complaints = [
    { id: "CMP-2024-001", complaintId: "CMP-2024-001", trackingId: "TRK-001-XYZ", title: "Pothole on Main Street causing accidents", description: "Large pothole near the junction of Main St and Oak Ave has caused 3 accidents this week. Needs urgent repair.", category: "Roads & Infrastructure", priority: "high", status: "in-progress", citizen: "citizen-001", citizenName: "Emeka Johnson", citizenEmail: "emeka@email.com", citizenPhone: "+234-801-234-5678", location: "Main St & Oak Ave, Lagos", assignedTo: "staff-001", assignedToName: "Amaka Okonkwo", departmentName: "Roads & Infrastructure", attachments: [], comments: [{ id: uuidv4(), author: "Amaka Okonkwo", role: "staff", text: "Site inspection done. Materials requested.", isPublic: true, timestamp: new Date("2024-11-12").toISOString() }], createdAt: new Date("2024-11-10").toISOString(), updatedAt: new Date("2024-11-12").toISOString() },
    { id: "CMP-2024-002", complaintId: "CMP-2024-002", trackingId: "TRK-002-ABC", title: "Contaminated water supply in Ikeja district", description: "Water from the tap has been brown and smells foul for 5 days. Multiple households affected.", category: "Water & Sanitation", priority: "critical", status: "open", citizenName: "Fatima Bello", citizenEmail: "fatima.b@email.com", citizenPhone: "+234-802-345-6789", location: "Block 12, Ikeja GRA, Lagos", assignedTo: null, assignedToName: null, departmentName: "Water & Sanitation", attachments: [], comments: [], createdAt: new Date("2024-11-14").toISOString(), updatedAt: new Date("2024-11-14").toISOString() },
    { id: "CMP-2024-003", complaintId: "CMP-2024-003", trackingId: "TRK-003-DEF", title: "Street lights out for 2 weeks on Palm Avenue", description: "All 12 street lights on Palm Avenue have been non-functional. Security concerns at night.", category: "Electricity & Lighting", priority: "medium", status: "resolved", citizenName: "Tunde Adeyemi", citizenEmail: "tunde.a@email.com", citizenPhone: "+234-803-456-7890", location: "Palm Avenue, Surulere, Lagos", assignedTo: null, assignedToName: null, departmentName: "Electricity & Lighting", attachments: [], comments: [{ id: uuidv4(), author: "System", role: "admin", text: "All lights have been repaired and tested.", isPublic: true, timestamp: new Date("2024-11-08").toISOString() }], resolvedAt: new Date("2024-11-08").toISOString(), createdAt: new Date("2024-11-01").toISOString(), updatedAt: new Date("2024-11-08").toISOString() },
    { id: "CMP-2024-004", complaintId: "CMP-2024-004", trackingId: "TRK-004-GHI", title: "Uncollected garbage for 3 weeks", description: "Refuse bins on Balogun Street haven't been emptied. Health hazard — flies and rodents.", category: "Waste Management", priority: "high", status: "open", citizenName: "Ngozi Eze", citizenEmail: "ngozi.e@email.com", citizenPhone: "+234-804-567-8901", location: "Balogun Street, Lagos Island", assignedTo: null, assignedToName: null, departmentName: "Waste Management", attachments: [], comments: [], createdAt: new Date("2024-11-13").toISOString(), updatedAt: new Date("2024-11-13").toISOString() },
  ];
  mem.srqs = [
    { id: "SRQ-2024-001", requestId: "SRQ-2024-001", trackingId: "TRK-SRQ-001", service: "Birth Certificate", category: "Civil Registry", status: "processing", citizenName: "Chisom Obi", citizenEmail: "chisom.o@email.com", citizenPhone: "+234-805-678-9012", attachments: [], comments: [], createdAt: new Date("2024-11-05").toISOString(), updatedAt: new Date("2024-11-10").toISOString(), estimatedCompletion: new Date("2024-11-20").toISOString() },
    { id: "SRQ-2024-002", requestId: "SRQ-2024-002", trackingId: "TRK-SRQ-002", service: "Business Registration", category: "Business & Commerce", status: "approved", citizenName: "Adaeze Okoro", citizenEmail: "adaeze.o@email.com", citizenPhone: "+234-806-789-0123", attachments: [], comments: [], createdAt: new Date("2024-10-28").toISOString(), updatedAt: new Date("2024-11-04").toISOString(), estimatedCompletion: new Date("2024-11-10").toISOString() },
  ];
  mem.notifs = [];
  console.log("📦 Using in-memory store. Start MongoDB for persistence.");
}

// ─── MongoDB Connect ──────────────────────────────────────────────────────────
mongoose.connect(MONGO_URI)
  .then(async () => {
    console.log("✅ MongoDB connected:", MONGO_URI);
    const count = await User.countDocuments();
    if (count === 0) await seedMongo();
  })
  .catch(() => initInMemory());

async function seedMongo() {
  const h = (p) => bcrypt.hashSync(p, 10);
  const [admin, s1, s2, c1] = await User.insertMany([
    { name: "Admin User", email: "admin@gov.ng", password: h("admin123"), role: "admin", department: "All Departments" },
    { name: "Amaka Okonkwo", email: "amaka@gov.ng", password: h("staff123"), role: "staff", department: "Roads & Infrastructure" },
    { name: "Chidi Nwosu", email: "chidi@gov.ng", password: h("staff123"), role: "staff", department: "Water & Sanitation" },
    { name: "Emeka Johnson", email: "emeka@email.com", password: h("citizen123"), role: "citizen", phone: "+234-801-234-5678" },
  ]);
  await Department.insertMany([
    { name: "Roads & Infrastructure", categories: ["Roads & Infrastructure"], head: "Eng. Bola Adewale" },
    { name: "Water & Sanitation", categories: ["Water & Sanitation"], head: "Dr. Ngozi Adeyemi" },
    { name: "Waste Management", categories: ["Waste Management"], head: "Mr. Emeka Obi" },
    { name: "Electricity & Lighting", categories: ["Electricity & Lighting"], head: "Engr. Tunde Bakare" },
    { name: "Health Services", categories: ["Health Services"], head: "Dr. Fatima Abubakar" },
    { name: "Education", categories: ["Education"], head: "Prof. Adaeze Okeke" },
  ]);
  await Complaint.insertMany([
    { complaintId: "CMP-2024-001", trackingId: "TRK-001-XYZ", title: "Pothole on Main Street", description: "Large pothole near Main St causing accidents.", category: "Roads & Infrastructure", priority: "high", status: "in-progress", citizen: c1._id, citizenName: "Emeka Johnson", citizenEmail: "emeka@email.com", location: "Main St, Lagos", assignedTo: s1._id, assignedToName: "Amaka Okonkwo", comments: [{ id: uuidv4(), author: "Amaka Okonkwo", authorId: s1._id, role: "staff", text: "Site inspection done.", isPublic: true }] },
    { complaintId: "CMP-2024-002", trackingId: "TRK-002-ABC", title: "Contaminated water in Ikeja", description: "Brown, foul-smelling water for 5 days.", category: "Water & Sanitation", priority: "critical", status: "open", citizenName: "Fatima Bello", citizenEmail: "fatima.b@email.com", location: "Ikeja GRA" },
    { complaintId: "CMP-2024-003", trackingId: "TRK-003-DEF", title: "Street lights out on Palm Avenue", description: "12 street lights non-functional for 2 weeks.", category: "Electricity & Lighting", priority: "medium", status: "resolved", citizenName: "Tunde Adeyemi", citizenEmail: "tunde.a@email.com", location: "Palm Ave, Surulere", resolvedAt: new Date() },
  ]);
  await ServiceRequest.insertMany([
    { requestId: "SRQ-2024-001", trackingId: "TRK-SRQ-001", service: "Birth Certificate", category: "Civil Registry", status: "processing", citizenName: "Chisom Obi", citizenEmail: "chisom.o@email.com", estimatedCompletion: new Date(Date.now() + 14 * 86400000) },
  ]);
  console.log("🌱 MongoDB seeded");
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const genId = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2,5).toUpperCase()}`;
const genTracking = () => `TRK-${Math.random().toString(36).substr(2,8).toUpperCase()}`;
const memFind = (arr, id) => arr.find((x) => x.id === id || x._id === id);
const memIdx = (arr, id) => arr.findIndex((x) => x.id === id || x._id === id);

const notify = async (recipientId, title, message, type, relatedId, relatedType) => {
  if (!recipientId) return;
  if (useMemory) {
    mem.notifs.push({ id: uuidv4(), recipient: recipientId, title, message, type: type || "general", relatedId, relatedType, isRead: false, createdAt: new Date().toISOString() });
  } else {
    await Notification.create({ recipient: recipientId, title, message, type, relatedId: String(relatedId), relatedType }).catch(() => {});
  }
};

// ─── Auth Middleware ──────────────────────────────────────────────────────────
const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "Unauthorized" });
  try { req.user = jwt.verify(token, JWT_SECRET); next(); }
  catch { res.status(401).json({ error: "Invalid token" }); }
};
const adminOnly = (req, res, next) => req.user.role !== "admin" ? res.status(403).json({ error: "Admin only" }) : next();
const staffOrAdmin = (req, res, next) => !["staff","admin"].includes(req.user.role) ? res.status(403).json({ error: "Staff or admin only" }) : next();
const required = (fields) => (req, res, next) => {
  const miss = fields.filter((f) => !req.body[f]);
  return miss.length ? res.status(400).json({ error: `Missing: ${miss.join(", ")}` }) : next();
};

// ════════════════════════════════════════════════════════════════
// AUTH
// ════════════════════════════════════════════════════════════════

app.post("/api/auth/register", required(["name","email","password"]), async (req, res) => {
  const { name, email, password, phone, address } = req.body;
  if (password.length < 6) return res.status(400).json({ error: "Password must be at least 6 characters" });
  try {
    if (useMemory) {
      if (mem.users.find((u) => u.email === email.toLowerCase())) return res.status(409).json({ error: "Email already registered" });
      const u = { id: genId("CIT"), name, email: email.toLowerCase(), password: bcrypt.hashSync(password, 10), role: "citizen", phone: phone||"", address: address||"", isActive: true, createdAt: new Date().toISOString() };
      mem.users.push(u);
      const token = jwt.sign({ id: u.id, email: u.email, role: u.role, name: u.name }, JWT_SECRET, { expiresIn: "8h" });
      const { password: _, ...safe } = u;
      return res.status(201).json({ token, user: safe });
    }
    if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ error: "Email already registered" });
    const u = await User.create({ name, email, password: bcrypt.hashSync(password, 10), role: "citizen", phone, address });
    const token = jwt.sign({ id: u._id, email: u.email, role: u.role, name: u.name }, JWT_SECRET, { expiresIn: "8h" });
    res.status(201).json({ token, user: { id: u._id, name: u.name, email: u.email, role: u.role } });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.post("/api/auth/login", required(["email","password"]), async (req, res) => {
  const { email, password } = req.body;
  try {
    const u = useMemory ? mem.users.find((u) => u.email === email.toLowerCase()) : await User.findOne({ email: email.toLowerCase() });
    if (!u || !bcrypt.compareSync(password, u.password)) return res.status(401).json({ error: "Invalid credentials" });
    if (!u.isActive) return res.status(403).json({ error: "Account deactivated" });
    const id = u._id || u.id;
    const token = jwt.sign({ id, email: u.email, role: u.role, name: u.name, department: u.department }, JWT_SECRET, { expiresIn: "8h" });
    res.json({ token, user: { id, name: u.name, email: u.email, role: u.role, department: u.department } });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.get("/api/auth/me", auth, async (req, res) => {
  try {
    if (useMemory) {
      const u = mem.users.find((u) => (u.id||u._id) === req.user.id);
      if (!u) return res.status(404).json({ error: "Not found" });
      const { password, ...safe } = u;
      return res.json(safe);
    }
    const u = await User.findById(req.user.id).select("-password");
    if (!u) return res.status(404).json({ error: "Not found" });
    res.json(u);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ════════════════════════════════════════════════════════════════
// DEPARTMENTS
// ════════════════════════════════════════════════════════════════

app.get("/api/departments", async (req, res) => {
  try {
    if (useMemory) return res.json(mem.depts);
    res.json(await Department.find().sort("name"));
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.post("/api/departments", auth, adminOnly, async (req, res) => {
  const { name, description, head, email, phone, categories } = req.body;
  if (!name) return res.status(400).json({ error: "Name required" });
  try {
    if (useMemory) {
      const d = { id: genId("DEPT"), name, description, head, email, phone, categories: categories||[], createdAt: new Date().toISOString() };
      mem.depts.push(d);
      return res.status(201).json(d);
    }
    res.status(201).json(await Department.create({ name, description, head, email, phone, categories }));
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ════════════════════════════════════════════════════════════════
// COMPLAINTS
// ════════════════════════════════════════════════════════════════

app.post("/api/complaints", upload.array("attachments", 5), async (req, res) => {
  const { title, description, category, priority, citizenName, citizenEmail, citizenPhone, location, citizenId } = req.body;
  if (!title || !description || !category || !citizenName || !citizenEmail)
    return res.status(400).json({ error: "Required fields missing" });
  const attachments = (req.files||[]).map((f) => ({ filename: f.filename, originalName: f.originalname, mimetype: f.mimetype, size: f.size, url: `/uploads/${f.filename}` }));
  const complaintId = genId("CMP"), trackingId = genTracking();
  try {
    if (useMemory) {
      const c = { id: complaintId, complaintId, trackingId, title, description, category, priority: priority||"medium", status: "open", citizen: citizenId||null, citizenName, citizenEmail, citizenPhone: citizenPhone||"", location: location||"", assignedTo: null, assignedToName: null, departmentName: null, attachments, comments: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      mem.complaints.push(c);
      if (citizenId) await notify(citizenId, "Complaint Received", `"${title}" received. Tracking: ${trackingId}`, "complaint_update", complaintId, "complaint");
      return res.status(201).json({ message: "Complaint submitted", trackingId, id: complaintId });
    }
    const c = await Complaint.create({ complaintId, trackingId, title, description, category, priority: priority||"medium", citizen: citizenId||undefined, citizenName, citizenEmail, citizenPhone, location, attachments });
    if (citizenId) await notify(citizenId, "Complaint Received", `"${title}" received. Tracking: ${trackingId}`, "complaint_update", c._id, "complaint");
    res.status(201).json({ message: "Complaint submitted", trackingId, id: c._id });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.get("/api/complaints/track/:trackingId", async (req, res) => {
  try {
    const c = useMemory ? mem.complaints.find((x) => x.trackingId === req.params.trackingId) : await Complaint.findOne({ trackingId: req.params.trackingId });
    if (!c) return res.status(404).json({ error: "Not found" });
    res.json(c);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.get("/api/complaints/my", auth, async (req, res) => {
  try {
    if (useMemory) return res.json(mem.complaints.filter((c) => c.citizen === req.user.id || c.citizenEmail === req.user.email).sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt)));
    res.json(await Complaint.find({ $or: [{ citizen: req.user.id }, { citizenEmail: req.user.email }] }).sort("-createdAt"));
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.get("/api/complaints", auth, staffOrAdmin, async (req, res) => {
  const { status, category, priority, search } = req.query;
  try {
    if (useMemory) {
      let data = [...mem.complaints];
      if (req.user.role === "staff") data = data.filter((c) => c.assignedTo === req.user.id || !c.assignedTo);
      if (status) data = data.filter((c) => c.status === status);
      if (category) data = data.filter((c) => c.category === category);
      if (priority) data = data.filter((c) => c.priority === priority);
      if (search) data = data.filter((c) => c.title.toLowerCase().includes(search.toLowerCase()) || c.complaintId?.toLowerCase().includes(search.toLowerCase()));
      return res.json(data.sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt)));
    }
    const q = {};
    if (req.user.role === "staff") q.$or = [{ assignedTo: req.user.id }, { assignedTo: null }];
    if (status) q.status = status;
    if (category) q.category = category;
    if (priority) q.priority = priority;
    if (search) q.title = new RegExp(search, "i");
    res.json(await Complaint.find(q).sort("-createdAt").populate("assignedTo","name"));
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.get("/api/complaints/:id", auth, async (req, res) => {
  try {
    if (useMemory) {
      const c = memFind(mem.complaints, req.params.id);
      return c ? res.json(c) : res.status(404).json({ error: "Not found" });
    }
    const c = await Complaint.findById(req.params.id).populate("assignedTo","name email").populate("citizen","name email phone");
    if (!c) return res.status(404).json({ error: "Not found" });
    res.json(c);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.patch("/api/complaints/:id/status", auth, staffOrAdmin, async (req, res) => {
  const { status } = req.body;
  try {
    if (useMemory) {
      const idx = memIdx(mem.complaints, req.params.id);
      if (idx === -1) return res.status(404).json({ error: "Not found" });
      Object.assign(mem.complaints[idx], { status, updatedAt: new Date().toISOString(), ...(status==="resolved" ? { resolvedAt: new Date().toISOString() } : {}) });
      const c = mem.complaints[idx];
      if (c.citizen) await notify(c.citizen, "Status Update", `Complaint "${c.title}" → ${status}`, "complaint_update", c.id, "complaint");
      return res.json(c);
    }
    const upd = { status }; if (status==="resolved") upd.resolvedAt = new Date();
    const c = await Complaint.findByIdAndUpdate(req.params.id, upd, { new: true });
    if (!c) return res.status(404).json({ error: "Not found" });
    if (c.citizen) await notify(c.citizen, "Status Update", `Complaint "${c.title}" → ${status}`, "complaint_update", c._id, "complaint");
    res.json(c);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.patch("/api/complaints/:id/assign", auth, adminOnly, async (req, res) => {
  const { staffId } = req.body;
  try {
    if (useMemory) {
      const idx = memIdx(mem.complaints, req.params.id);
      if (idx === -1) return res.status(404).json({ error: "Not found" });
      const staff = memFind(mem.users, staffId);
      Object.assign(mem.complaints[idx], { assignedTo: staffId, assignedToName: staff?.name||null, updatedAt: new Date().toISOString() });
      if (staffId) await notify(staffId, "Complaint Assigned", `"${mem.complaints[idx].title}" assigned to you`, "assignment", mem.complaints[idx].id, "complaint");
      return res.json(mem.complaints[idx]);
    }
    const staff = await User.findById(staffId);
    const c = await Complaint.findByIdAndUpdate(req.params.id, { assignedTo: staffId, assignedToName: staff?.name }, { new: true });
    if (!c) return res.status(404).json({ error: "Not found" });
    if (staffId) await notify(staffId, "Complaint Assigned", `"${c.title}" assigned to you`, "assignment", c._id, "complaint");
    res.json(c);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.post("/api/complaints/:id/comments", auth, async (req, res) => {
  const { text, isPublic } = req.body;
  if (!text) return res.status(400).json({ error: "Text required" });
  const comment = { id: uuidv4(), author: req.user.name, authorId: req.user.id, role: req.user.role, text, isPublic: isPublic !== false, timestamp: new Date().toISOString() };
  try {
    if (useMemory) {
      const idx = memIdx(mem.complaints, req.params.id);
      if (idx === -1) return res.status(404).json({ error: "Not found" });
      mem.complaints[idx].comments.push(comment);
      mem.complaints[idx].updatedAt = new Date().toISOString();
      const c = mem.complaints[idx];
      if (c.citizen && c.citizen !== req.user.id) await notify(c.citizen, "New Response", `A response was added to your complaint "${c.title}"`, "comment", c.id, "complaint");
      return res.json(comment);
    }
    const c = await Complaint.findByIdAndUpdate(req.params.id, { $push: { comments: comment } }, { new: true });
    if (!c) return res.status(404).json({ error: "Not found" });
    if (c.citizen && String(c.citizen) !== req.user.id) await notify(c.citizen, "New Response", `A response was added to "${c.title}"`, "comment", c._id, "complaint");
    res.json(comment);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ════════════════════════════════════════════════════════════════
// SERVICE REQUESTS
// ════════════════════════════════════════════════════════════════

app.post("/api/service-requests", upload.array("attachments", 5), async (req, res) => {
  const { service, description, category, citizenName, citizenEmail, citizenPhone, citizenId } = req.body;
  if (!service || !citizenName || !citizenEmail) return res.status(400).json({ error: "Required fields missing" });
  const attachments = (req.files||[]).map((f) => ({ filename: f.filename, originalName: f.originalname, mimetype: f.mimetype, size: f.size, url: `/uploads/${f.filename}` }));
  const requestId = genId("SRQ"), trackingId = genTracking();
  try {
    if (useMemory) {
      const r = { id: requestId, requestId, trackingId, service, description, category, status: "pending", citizen: citizenId||null, citizenName, citizenEmail, citizenPhone: citizenPhone||"", attachments, comments: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), estimatedCompletion: new Date(Date.now()+14*86400000).toISOString() };
      mem.srqs.push(r);
      if (citizenId) await notify(citizenId, "Service Request Received", `"${service}" request received. Tracking: ${trackingId}`, "service_update", requestId, "service");
      return res.status(201).json({ message: "Service request submitted", trackingId, id: requestId });
    }
    const r = await ServiceRequest.create({ requestId, trackingId, service, description, category, citizen: citizenId||undefined, citizenName, citizenEmail, citizenPhone, attachments, estimatedCompletion: new Date(Date.now()+14*86400000) });
    if (citizenId) await notify(citizenId, "Service Request Received", `"${service}" received. Tracking: ${trackingId}`, "service_update", r._id, "service");
    res.status(201).json({ message: "Service request submitted", trackingId, id: r._id });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.get("/api/service-requests/track/:trackingId", async (req, res) => {
  try {
    const r = useMemory ? mem.srqs.find((x) => x.trackingId === req.params.trackingId) : await ServiceRequest.findOne({ trackingId: req.params.trackingId });
    if (!r) return res.status(404).json({ error: "Not found" });
    res.json(r);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.get("/api/service-requests/my", auth, async (req, res) => {
  try {
    if (useMemory) return res.json(mem.srqs.filter((r) => r.citizen === req.user.id || r.citizenEmail === req.user.email).sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt)));
    res.json(await ServiceRequest.find({ $or: [{ citizen: req.user.id },{ citizenEmail: req.user.email }] }).sort("-createdAt"));
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.get("/api/service-requests", auth, staffOrAdmin, async (req, res) => {
  const { status, category } = req.query;
  try {
    if (useMemory) {
      let data = [...mem.srqs];
      if (status) data = data.filter((r) => r.status === status);
      if (category) data = data.filter((r) => r.category === category);
      return res.json(data.sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt)));
    }
    const q = {}; if (status) q.status = status; if (category) q.category = category;
    res.json(await ServiceRequest.find(q).sort("-createdAt"));
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.patch("/api/service-requests/:id/status", auth, staffOrAdmin, async (req, res) => {
  const { status } = req.body;
  try {
    if (useMemory) {
      const idx = memIdx(mem.srqs, req.params.id);
      if (idx === -1) return res.status(404).json({ error: "Not found" });
      Object.assign(mem.srqs[idx], { status, updatedAt: new Date().toISOString() });
      const r = mem.srqs[idx];
      if (r.citizen) await notify(r.citizen, "Service Update", `"${r.service}" → ${status}`, "service_update", r.id, "service");
      return res.json(r);
    }
    const r = await ServiceRequest.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!r) return res.status(404).json({ error: "Not found" });
    if (r.citizen) await notify(r.citizen, "Service Update", `"${r.service}" → ${status}`, "service_update", r._id, "service");
    res.json(r);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ════════════════════════════════════════════════════════════════
// NOTIFICATIONS
// ════════════════════════════════════════════════════════════════

app.get("/api/notifications", auth, async (req, res) => {
  try {
    if (useMemory) return res.json(mem.notifs.filter((n) => n.recipient === req.user.id).sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt)).slice(0,50));
    res.json(await Notification.find({ recipient: req.user.id }).sort("-createdAt").limit(50));
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.patch("/api/notifications/read-all", auth, async (req, res) => {
  try {
    if (useMemory) { mem.notifs.forEach((n) => { if (n.recipient === req.user.id) n.isRead = true; }); return res.json({ success: true }); }
    await Notification.updateMany({ recipient: req.user.id, isRead: false }, { isRead: true });
    res.json({ success: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.patch("/api/notifications/:id/read", auth, async (req, res) => {
  try {
    if (useMemory) { const n = mem.notifs.find((n) => n.id === req.params.id); if (n) n.isRead = true; return res.json({ success: true }); }
    await Notification.findByIdAndUpdate(req.params.id, { isRead: true });
    res.json({ success: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ════════════════════════════════════════════════════════════════
// DASHBOARD STATS
// ════════════════════════════════════════════════════════════════

app.get("/api/dashboard/stats", auth, staffOrAdmin, async (req, res) => {
  try {
    let cmp, srq, staffList;
    if (useMemory) { cmp = mem.complaints; srq = mem.srqs; staffList = mem.users.filter((u) => u.role === "staff"); }
    else { [cmp, srq, staffList] = await Promise.all([Complaint.find(), ServiceRequest.find(), User.find({ role: "staff" }).select("-password")]); }
    const now = new Date();
    const byCategory = {};
    cmp.forEach((c) => { byCategory[c.category] = (byCategory[c.category]||0) + 1; });
    const monthlyTrend = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
      return { month: d.toLocaleString("default", { month: "short" }), count: cmp.filter((c) => { const cd = new Date(c.createdAt); return cd.getMonth()===d.getMonth() && cd.getFullYear()===d.getFullYear(); }).length };
    });
    res.json({ complaints: { total: cmp.length, open: cmp.filter((c) => c.status==="open").length, inProgress: cmp.filter((c) => c.status==="in-progress").length, resolved: cmp.filter((c) => c.status==="resolved").length, critical: cmp.filter((c) => c.priority==="critical").length }, serviceRequests: { total: srq.length, pending: srq.filter((r) => r.status==="pending").length, processing: srq.filter((r) => r.status==="processing").length, approved: srq.filter((r) => r.status==="approved").length }, byCategory, monthlyTrend, staff: staffList });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// Reports
app.get("/api/reports/summary", auth, staffOrAdmin, async (req, res) => {
  try {
    const cmp = useMemory ? mem.complaints : await Complaint.find();
    const srq = useMemory ? mem.srqs : await ServiceRequest.find();
    const resolved = cmp.filter((c) => c.resolvedAt && c.createdAt);
    const avgMs = resolved.length ? resolved.reduce((acc,c) => acc + (new Date(c.resolvedAt)-new Date(c.createdAt)), 0) / resolved.length : 0;
    res.json({ totalComplaints: cmp.length, resolvedRate: cmp.length ? Math.round((cmp.filter((c)=>c.status==="resolved").length/cmp.length)*100) : 0, avgResolutionDays: Math.round(avgMs/86400000), byPriority: { critical: cmp.filter((c)=>c.priority==="critical").length, high: cmp.filter((c)=>c.priority==="high").length, medium: cmp.filter((c)=>c.priority==="medium").length, low: cmp.filter((c)=>c.priority==="low").length }, totalServiceRequests: srq.length, serviceApprovalRate: srq.length ? Math.round((srq.filter((r)=>r.status==="approved").length/srq.length)*100) : 0 });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ════════════════════════════════════════════════════════════════
// STAFF MANAGEMENT
// ════════════════════════════════════════════════════════════════

app.get("/api/staff", auth, adminOnly, async (req, res) => {
  try {
    if (useMemory) return res.json(mem.users.filter((u) => u.role==="staff").map(({password,...u})=>u));
    res.json(await User.find({ role: "staff" }).select("-password"));
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.post("/api/staff", auth, adminOnly, required(["name","email","password"]), async (req, res) => {
  const { name, email, department, password } = req.body;
  try {
    if (useMemory) {
      if (mem.users.find((u) => u.email===email)) return res.status(409).json({ error: "Email exists" });
      const s = { id: genId("STF"), name, email, password: bcrypt.hashSync(password,10), role: "staff", department: department||"General", isActive: true, createdAt: new Date().toISOString() };
      mem.users.push(s);
      const { password: _, ...safe } = s;
      return res.status(201).json(safe);
    }
    if (await User.findOne({ email })) return res.status(409).json({ error: "Email exists" });
    const s = await User.create({ name, email, password: bcrypt.hashSync(password,10), role: "staff", department });
    res.status(201).json({ id: s._id, name: s.name, email: s.email, role: s.role, department: s.department });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// Global error handler
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) return res.status(400).json({ error: `Upload error: ${err.message}` });
  res.status(500).json({ error: err.message || "Server error" });
});

app.listen(PORT, () => console.log(`🏛️  E-Gov Portal running on :${PORT} | Store: ${useMemory?"Memory":"MongoDB"}`));
