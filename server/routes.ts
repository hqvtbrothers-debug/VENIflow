import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import session from "express-session";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import connectPgSimple from "connect-pg-simple";
import pg from "pg";
import bcrypt from "bcrypt";
import { storage } from "./storage";
import { extractOrderFromEmail } from "./ai";
import { z } from "zod";

const PgSession = connectPgSimple(session);
const { Pool } = pg;

declare module "express-session" {
  interface SessionData {
    userId: string;
    companyId: string;
  }
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) {
    return res.status(401).json({ error: "Nepřihlášen" });
  }
  next();
}

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  app.use(session({
    store: new PgSession({ pool, createTableIfMissing: true }),
    secret: process.env.SESSION_SECRET || "translog-secret-key-2026",
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 7 * 24 * 60 * 60 * 1000 },
  }));

  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(new LocalStrategy({ usernameField: "email" }, async (email, password, done) => {
    try {
      const user = await storage.getUserByEmail(email);
      if (!user) return done(null, false, { message: "Email nenalezen" });
      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) return done(null, false, { message: "Špatné heslo" });
      return done(null, user);
    } catch (err) {
      return done(err);
    }
  }));

  passport.serializeUser((user: any, done) => done(null, user.id));
  passport.deserializeUser(async (id: string, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user || false);
    } catch (err) {
      done(err);
    }
  });

  // --- AUTH ROUTES ---
  app.post("/api/auth/register", async (req, res) => {
    try {
      const { companyName, name, email, password } = req.body;
      if (!companyName || !name || !email || !password) {
        return res.status(400).json({ error: "Vyplňte všechna pole" });
      }
      const existing = await storage.getUserByEmail(email);
      if (existing) return res.status(409).json({ error: "Email již existuje" });

      const slug = companyName.toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") + "-" + Date.now().toString().slice(-4);

      const company = await storage.createCompany({ name: companyName, slug, plan: "starter" });
      const passwordHash = await bcrypt.hash(password, 10);
      const user = await storage.createUser({ companyId: company.id, email, passwordHash, name, role: "admin" });

      req.session.userId = user.id;
      req.session.companyId = company.id;
      res.json({ user: { ...user, passwordHash: undefined }, company });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Chyba při registraci" });
    }
  });

  app.post("/api/auth/login", async (req, res, next) => {
    passport.authenticate("local", async (err: any, user: any, info: any) => {
      if (err) return next(err);
      if (!user) return res.status(401).json({ error: info?.message || "Přihlášení selhalo" });
      req.session.userId = user.id;
      req.session.companyId = user.companyId;
      const company = await storage.getCompany(user.companyId);
      res.json({ user: { ...user, passwordHash: undefined }, company });
    })(req, res, next);
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy(() => res.json({ ok: true }));
  });

  app.get("/api/auth/me", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.session.userId!);
      if (!user) return res.status(401).json({ error: "Uživatel nenalezen" });
      const company = await storage.getCompany(user.companyId);
      res.json({ user: { ...user, passwordHash: undefined }, company });
    } catch (err) {
      res.status(500).json({ error: "Chyba" });
    }
  });

  // --- INBOX ROUTES ---
  app.get("/api/inbox", requireAuth, async (req, res) => {
    try {
      const items = await storage.getInboxItems(req.session.companyId!);
      res.json(items);
    } catch (err) {
      res.status(500).json({ error: "Chyba při načítání inboxu" });
    }
  });

  app.get("/api/inbox/stats", requireAuth, async (req, res) => {
    try {
      const stats = await storage.getInboxStats(req.session.companyId!);
      res.json(stats);
    } catch (err) {
      res.status(500).json({ error: "Chyba" });
    }
  });

  app.post("/api/inbox", requireAuth, async (req, res) => {
    try {
      const { fromEmail, subject, bodyText } = req.body;
      if (!bodyText) return res.status(400).json({ error: "Text emailu je povinný" });

      const item = await storage.createInboxItem({
        companyId: req.session.companyId!,
        fromEmail: fromEmail || null,
        subject: subject || null,
        bodyText,
        processingStatus: "new_inbox",
      });
      res.status(201).json(item);
    } catch (err) {
      res.status(500).json({ error: "Chyba při vytváření inbox itemu" });
    }
  });

  app.get("/api/inbox/:id", requireAuth, async (req, res) => {
    try {
      const item = await storage.getInboxItem(req.params.id, req.session.companyId!);
      if (!item) return res.status(404).json({ error: "Nenalezeno" });
      res.json(item);
    } catch (err) {
      res.status(500).json({ error: "Chyba" });
    }
  });

  app.delete("/api/inbox/:id", requireAuth, async (req, res) => {
    try {
      await storage.deleteInboxItem(req.params.id, req.session.companyId!);
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: "Chyba při mazání" });
    }
  });

  app.get("/api/inbox/:id/draft", requireAuth, async (req, res) => {
    try {
      const draft = await storage.getOrderDraftByInboxItemId(req.params.id as string, req.session.companyId!);
      if (!draft) return res.status(404).json({ error: "Draft nenalezen" });
      res.json(draft);
    } catch (err) {
      res.status(500).json({ error: "Chyba" });
    }
  });

  app.post("/api/inbox/:id/parse", requireAuth, async (req, res) => {
    const { id } = req.params;
    const companyId = req.session.companyId!;
    try {
      const item = await storage.getInboxItem(id, companyId);
      if (!item) return res.status(404).json({ error: "Nenalezeno" });

      await storage.updateInboxItemStatus(id, companyId, "parsing");

      const extracted = await extractOrderFromEmail(
        item.subject || "",
        item.fromEmail || "",
        item.bodyText
      );

      const missingCount = extracted.missingFields.length;
      const status = missingCount === 0 ? "ready_for_approval" : "needs_review";
      await storage.updateInboxItemStatus(id, companyId, status);

      const draft = await storage.createOrderDraft({
        companyId,
        inboxItemId: id,
        customerName: extracted.customerName,
        pickupLocation: extracted.pickupLocation,
        deliveryLocation: extracted.deliveryLocation,
        loadingDate: extracted.loadingDate,
        unloadingDate: extracted.unloadingDate,
        cargoDescription: extracted.cargoDescription,
        palletCount: extracted.palletCount,
        referenceNumber: extracted.referenceNumber,
        priceAmount: extracted.priceAmount,
        priceCurrency: extracted.priceCurrency,
        vehicleRequirement: extracted.vehicleRequirement,
        notes: extracted.notes,
        aiConfidence: String(extracted.aiConfidence),
        aiWarnings: extracted.aiWarnings,
        missingFields: extracted.missingFields,
        reviewStatus: "pending",
      });

      res.json({ item: await storage.getInboxItem(id, companyId), draft });
    } catch (err) {
      console.error("Parse error:", err);
      await storage.updateInboxItemStatus(id, companyId, "error");
      res.status(500).json({ error: "Chyba při parsování" });
    }
  });

  // --- DRAFT ROUTES ---
  app.get("/api/drafts", requireAuth, async (req, res) => {
    try {
      const drafts = await storage.getOrderDrafts(req.session.companyId!);
      res.json(drafts);
    } catch (err) {
      res.status(500).json({ error: "Chyba při načítání draftů" });
    }
  });

  app.get("/api/drafts/:id", requireAuth, async (req, res) => {
    try {
      const draft = await storage.getOrderDraft(req.params.id, req.session.companyId!);
      if (!draft) return res.status(404).json({ error: "Nenalezeno" });
      res.json(draft);
    } catch (err) {
      res.status(500).json({ error: "Chyba" });
    }
  });

  app.patch("/api/drafts/:id", requireAuth, async (req, res) => {
    try {
      const draft = await storage.updateOrderDraft(req.params.id, req.session.companyId!, req.body);
      if (!draft) return res.status(404).json({ error: "Nenalezeno" });
      res.json(draft);
    } catch (err) {
      res.status(500).json({ error: "Chyba při ukládání" });
    }
  });

  app.post("/api/drafts/:id/approve", requireAuth, async (req, res) => {
    try {
      const order = await storage.approveOrderDraft(
        req.params.id,
        req.session.companyId!,
        req.session.userId!
      );
      if (!order) return res.status(404).json({ error: "Draft nenalezen" });
      res.json(order);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Chyba při schvalování" });
    }
  });

  app.post("/api/drafts/:id/reject", requireAuth, async (req, res) => {
    try {
      const draft = await storage.rejectOrderDraft(req.params.id, req.session.companyId!);
      if (!draft) return res.status(404).json({ error: "Nenalezeno" });
      res.json(draft);
    } catch (err) {
      res.status(500).json({ error: "Chyba" });
    }
  });

  app.post("/api/drafts/:id/reparse", requireAuth, async (req, res) => {
    try {
      const draft = await storage.getOrderDraft(req.params.id, req.session.companyId!);
      if (!draft || !draft.inboxItem) return res.status(404).json({ error: "Nenalezeno" });

      const inboxItem = draft.inboxItem;
      await storage.updateInboxItemStatus(inboxItem.id, req.session.companyId!, "parsing");

      const extracted = await extractOrderFromEmail(
        inboxItem.subject || "",
        inboxItem.fromEmail || "",
        inboxItem.bodyText
      );

      const updatedDraft = await storage.updateOrderDraft(req.params.id, req.session.companyId!, {
        customerName: extracted.customerName,
        pickupLocation: extracted.pickupLocation,
        deliveryLocation: extracted.deliveryLocation,
        loadingDate: extracted.loadingDate,
        unloadingDate: extracted.unloadingDate,
        cargoDescription: extracted.cargoDescription,
        palletCount: extracted.palletCount,
        referenceNumber: extracted.referenceNumber,
        priceAmount: extracted.priceAmount,
        priceCurrency: extracted.priceCurrency,
        vehicleRequirement: extracted.vehicleRequirement,
        notes: extracted.notes,
        aiConfidence: String(extracted.aiConfidence),
        aiWarnings: extracted.aiWarnings,
        missingFields: extracted.missingFields,
      });

      const missingCount = extracted.missingFields.length;
      const status = missingCount === 0 ? "ready_for_approval" : "needs_review";
      await storage.updateInboxItemStatus(inboxItem.id, req.session.companyId!, status);

      res.json(updatedDraft);
    } catch (err) {
      res.status(500).json({ error: "Chyba při re-parsování" });
    }
  });

  // --- ORDER ROUTES ---
  app.get("/api/orders", requireAuth, async (req, res) => {
    try {
      const { status, search } = req.query;
      const orders = await storage.getTransportOrders(req.session.companyId!, {
        status: status as string,
        search: search as string,
      });
      res.json(orders);
    } catch (err) {
      res.status(500).json({ error: "Chyba při načítání objednávek" });
    }
  });

  app.get("/api/orders/stats", requireAuth, async (req, res) => {
    try {
      const stats = await storage.getOrderStats(req.session.companyId!);
      res.json(stats);
    } catch (err) {
      res.status(500).json({ error: "Chyba" });
    }
  });

  app.get("/api/orders/:id", requireAuth, async (req, res) => {
    try {
      const order = await storage.getTransportOrder(req.params.id, req.session.companyId!);
      if (!order) return res.status(404).json({ error: "Nenalezeno" });
      const events = await storage.getOrderEvents(req.session.companyId!, order.id);
      res.json({ ...order, events });
    } catch (err) {
      res.status(500).json({ error: "Chyba" });
    }
  });

  app.patch("/api/orders/:id", requireAuth, async (req, res) => {
    try {
      const order = await storage.updateTransportOrder(req.params.id, req.session.companyId!, req.body);
      if (!order) return res.status(404).json({ error: "Nenalezeno" });
      res.json(order);
    } catch (err) {
      res.status(500).json({ error: "Chyba" });
    }
  });

  app.post("/api/orders/:id/export", requireAuth, async (req, res) => {
    try {
      const order = await storage.exportTransportOrder(req.params.id, req.session.companyId!);
      if (!order) return res.status(404).json({ error: "Nenalezeno" });

      const exportData = {
        exportVersion: "1.0",
        exportedAt: new Date().toISOString(),
        platform: "TransLog SaaS",
        order: {
          orderNumber: order.orderNumber,
          customerName: order.customerName,
          pickupLocation: order.pickupLocation,
          deliveryLocation: order.deliveryLocation,
          loadingDate: order.loadingDate,
          unloadingDate: order.unloadingDate,
          cargoDescription: order.cargoDescription,
          palletCount: order.palletCount,
          referenceNumber: order.referenceNumber,
          priceAmount: order.priceAmount,
          priceCurrency: order.priceCurrency,
          vehicleRequirement: order.vehicleRequirement,
          notes: order.notes,
          status: order.status,
          approvedAt: order.approvedAt,
        },
      };

      res.setHeader("Content-Type", "application/json");
      res.setHeader("Content-Disposition", `attachment; filename="${order.orderNumber}.json"`);
      res.json(exportData);
    } catch (err) {
      res.status(500).json({ error: "Chyba při exportu" });
    }
  });

  // --- EVENTS ROUTES ---
  app.get("/api/events", requireAuth, async (req, res) => {
    try {
      const { entityId } = req.query;
      const events = await storage.getOrderEvents(req.session.companyId!, entityId as string);
      res.json(events);
    } catch (err) {
      res.status(500).json({ error: "Chyba" });
    }
  });

  return httpServer;
}
