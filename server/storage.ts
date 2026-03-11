import { db } from "./db";
import { eq, desc, and, ilike, or, count } from "drizzle-orm";
import {
  companies, users, inboxItems, orderDrafts, transportOrders, orderEvents,
  emailMessages, emailOrders, emailOrderItems, orderAttachments,
  type Company, type InsertCompany,
  type User, type InsertUser,
  type InboxItem, type InsertInboxItem,
  type OrderDraft, type InsertOrderDraft,
  type TransportOrder, type InsertTransportOrder,
  type OrderEvent, type InsertOrderEvent,
  type EmailMessage, type InsertEmailMessage,
  type EmailOrder, type InsertEmailOrder,
  type EmailOrderItem, type InsertEmailOrderItem,
  type OrderAttachment, type InsertOrderAttachment,
} from "@shared/schema";
import { sql } from "drizzle-orm";
import crypto from "crypto";

export interface IStorage {
  // Companies
  getCompany(id: string): Promise<Company | undefined>;
  getCompanyBySlug(slug: string): Promise<Company | undefined>;
  createCompany(data: InsertCompany): Promise<Company>;

  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUsersByCompany(companyId: string): Promise<User[]>;
  createUser(data: InsertUser): Promise<User>;

  // Inbox Items
  getInboxItems(companyId: string, status?: string): Promise<InboxItem[]>;
  getInboxItem(id: string, companyId: string): Promise<InboxItem | undefined>;
  createInboxItem(data: InsertInboxItem): Promise<InboxItem>;
  updateInboxItemStatus(id: string, companyId: string, status: InboxItem["processingStatus"]): Promise<InboxItem | undefined>;
  deleteInboxItem(id: string, companyId: string): Promise<void>;
  getInboxStats(companyId: string): Promise<{ status: string; cnt: number }[]>;

  // Order Drafts
  getOrderDrafts(companyId: string): Promise<(OrderDraft & { inboxItem?: InboxItem })[]>;
  getOrderDraft(id: string, companyId: string): Promise<(OrderDraft & { inboxItem?: InboxItem }) | undefined>;
  getOrderDraftByInboxItemId(inboxItemId: string, companyId: string): Promise<(OrderDraft & { inboxItem?: InboxItem }) | undefined>;
  createOrderDraft(data: InsertOrderDraft): Promise<OrderDraft>;
  updateOrderDraft(id: string, companyId: string, data: Partial<InsertOrderDraft>): Promise<OrderDraft | undefined>;
  approveOrderDraft(id: string, companyId: string, userId: string): Promise<TransportOrder | undefined>;
  rejectOrderDraft(id: string, companyId: string): Promise<OrderDraft | undefined>;

  // Transport Orders
  getTransportOrders(companyId: string, filters?: { status?: string; search?: string }): Promise<TransportOrder[]>;
  getTransportOrder(id: string, companyId: string): Promise<TransportOrder | undefined>;
  updateTransportOrder(id: string, companyId: string, data: Partial<InsertTransportOrder>): Promise<TransportOrder | undefined>;
  exportTransportOrder(id: string, companyId: string): Promise<TransportOrder | undefined>;
  getOrderStats(companyId: string): Promise<{ total: number; approved: number; exported: number; thisWeek: number }>;

  // Order Events
  getOrderEvents(companyId: string, entityId?: string): Promise<OrderEvent[]>;
  createOrderEvent(data: InsertOrderEvent): Promise<OrderEvent>;

  // Email Intake
  getCompanyByIntakeToken(token: string): Promise<Company | undefined>;
  createEmailMessage(data: InsertEmailMessage): Promise<EmailMessage>;
  getEmailMessageById(id: string): Promise<EmailMessage | undefined>;
  getEmailMessages(companyId: string, onlyOrders?: boolean): Promise<(EmailMessage & { order?: EmailOrder; itemCount: number })[]>;
  getEmailMessageDetail(id: string, companyId: string): Promise<(EmailMessage & { order?: EmailOrder & { items?: EmailOrderItem[] } }) | undefined>;
  updateEmailMessageStatus(id: string, status: EmailMessage["status"]): Promise<void>;
  updateEmailMessageClassification(id: string, data: { isOrder: number; classificationReason: string }): Promise<void>;
  createEmailOrder(data: InsertEmailOrder): Promise<EmailOrder>;
  createEmailOrderItem(data: InsertEmailOrderItem): Promise<EmailOrderItem>;
  getEmailOrderItems(orderId: string): Promise<EmailOrderItem[]>;

  // Order Attachments
  createOrderAttachment(data: InsertOrderAttachment): Promise<OrderAttachment>;
  getAttachmentsByInboxItemId(inboxItemId: string, companyId: string): Promise<OrderAttachment[]>;
  getAttachmentById(id: string, companyId: string): Promise<OrderAttachment | undefined>;
  getAttachmentsByTransportOrderId(orderId: string, companyId: string): Promise<OrderAttachment[]>;

  // Seed
  seedDemoData(): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getCompany(id: string) {
    const [c] = await db.select().from(companies).where(eq(companies.id, id));
    return c;
  }

  async getCompanyBySlug(slug: string) {
    const [c] = await db.select().from(companies).where(eq(companies.slug, slug));
    return c;
  }

  async createCompany(data: InsertCompany) {
    const [c] = await db.insert(companies).values({
      ...data,
      emailIntakeToken: data.emailIntakeToken || crypto.randomBytes(12).toString("hex"),
    }).returning();
    return c;
  }

  async getUser(id: string) {
    const [u] = await db.select().from(users).where(eq(users.id, id));
    return u;
  }

  async getUserByEmail(email: string) {
    const [u] = await db.select().from(users).where(eq(users.email, email));
    return u;
  }

  async getUsersByCompany(companyId: string) {
    return db.select().from(users).where(eq(users.companyId, companyId));
  }

  async createUser(data: InsertUser) {
    const [u] = await db.insert(users).values(data).returning();
    return u;
  }

  async getInboxItems(companyId: string, status?: string) {
    const conditions = [eq(inboxItems.companyId, companyId)];
    return db.select().from(inboxItems)
      .where(and(...conditions))
      .orderBy(desc(inboxItems.createdAt));
  }

  async getInboxItem(id: string, companyId: string) {
    const [item] = await db.select().from(inboxItems)
      .where(and(eq(inboxItems.id, id), eq(inboxItems.companyId, companyId)));
    return item;
  }

  async createInboxItem(data: InsertInboxItem) {
    const [item] = await db.insert(inboxItems).values(data).returning();
    return item;
  }

  async updateInboxItemStatus(id: string, companyId: string, status: InboxItem["processingStatus"]) {
    const [item] = await db.update(inboxItems)
      .set({ processingStatus: status })
      .where(and(eq(inboxItems.id, id), eq(inboxItems.companyId, companyId)))
      .returning();
    return item;
  }

  async deleteInboxItem(id: string, companyId: string) {
    await db.delete(orderDrafts).where(eq(orderDrafts.inboxItemId, id));
    await db.delete(inboxItems).where(and(eq(inboxItems.id, id), eq(inboxItems.companyId, companyId)));
  }

  async getInboxStats(companyId: string) {
    const result = await db
      .select({ status: inboxItems.processingStatus, cnt: count() })
      .from(inboxItems)
      .where(eq(inboxItems.companyId, companyId))
      .groupBy(inboxItems.processingStatus);
    return result.map(r => ({ status: r.status || "unknown", cnt: Number(r.cnt) }));
  }

  async getOrderDrafts(companyId: string) {
    const drafts = await db.select().from(orderDrafts)
      .where(eq(orderDrafts.companyId, companyId))
      .orderBy(desc(orderDrafts.createdAt));

    const results = await Promise.all(drafts.map(async draft => {
      const [inboxItem] = await db.select().from(inboxItems).where(eq(inboxItems.id, draft.inboxItemId));
      return { ...draft, inboxItem };
    }));
    return results;
  }

  async getOrderDraft(id: string, companyId: string) {
    const [draft] = await db.select().from(orderDrafts)
      .where(and(eq(orderDrafts.id, id), eq(orderDrafts.companyId, companyId)));
    if (!draft) return undefined;
    const [inboxItem] = await db.select().from(inboxItems).where(eq(inboxItems.id, draft.inboxItemId));
    return { ...draft, inboxItem };
  }

  async getOrderDraftByInboxItemId(inboxItemId: string, companyId: string) {
    const [draft] = await db.select().from(orderDrafts)
      .where(and(eq(orderDrafts.inboxItemId, inboxItemId), eq(orderDrafts.companyId, companyId)))
      .orderBy(desc(orderDrafts.createdAt));
    if (!draft) return undefined;
    const [inboxItem] = await db.select().from(inboxItems).where(eq(inboxItems.id, draft.inboxItemId));
    return { ...draft, inboxItem };
  }

  async createOrderDraft(data: InsertOrderDraft) {
    const [draft] = await db.insert(orderDrafts).values(data).returning();
    return draft;
  }

  async updateOrderDraft(id: string, companyId: string, data: Partial<InsertOrderDraft>) {
    const [draft] = await db.update(orderDrafts)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(orderDrafts.id, id), eq(orderDrafts.companyId, companyId)))
      .returning();
    return draft;
  }

  async approveOrderDraft(id: string, companyId: string, userId: string) {
    const [draft] = await db.select().from(orderDrafts)
      .where(and(eq(orderDrafts.id, id), eq(orderDrafts.companyId, companyId)));
    if (!draft) return undefined;

    const orderNumber = `TL-${Date.now().toString().slice(-6)}`;
    const [order] = await db.insert(transportOrders).values({
      companyId,
      orderNumber,
      customerName: draft.customerName || "Neznámý zákazník",
      pickupLocation: draft.pickupLocation || "Neznámá nakládka",
      deliveryLocation: draft.deliveryLocation || "Neznámá vykládka",
      loadingDate: draft.loadingDate,
      unloadingDate: draft.unloadingDate,
      cargoDescription: draft.cargoDescription,
      palletCount: draft.palletCount,
      referenceNumber: draft.referenceNumber,
      priceAmount: draft.priceAmount,
      priceCurrency: draft.priceCurrency || "EUR",
      vehicleRequirement: draft.vehicleRequirement,
      notes: draft.notes,
      status: "approved",
      approvedBy: userId,
      approvedAt: new Date(),
      exportStatus: "pending",
    }).returning();

    await db.update(orderDrafts)
      .set({ reviewStatus: "approved", updatedAt: new Date() })
      .where(eq(orderDrafts.id, id));

    await db.update(inboxItems)
      .set({ processingStatus: "ready_for_approval" })
      .where(eq(inboxItems.id, draft.inboxItemId));

    await this.createOrderEvent({
      companyId,
      entityType: "transport_order",
      entityId: order.id,
      eventType: "ORDER_APPROVED",
      payload: { draftId: id, orderNumber },
      createdBy: userId,
    });

    return order;
  }

  async rejectOrderDraft(id: string, companyId: string) {
    const [draft] = await db.update(orderDrafts)
      .set({ reviewStatus: "rejected", updatedAt: new Date() })
      .where(and(eq(orderDrafts.id, id), eq(orderDrafts.companyId, companyId)))
      .returning();

    if (draft) {
      await db.update(inboxItems)
        .set({ processingStatus: "error" })
        .where(eq(inboxItems.id, draft.inboxItemId));
    }
    return draft;
  }

  async getTransportOrders(companyId: string, filters?: { status?: string; search?: string }) {
    let query = db.select().from(transportOrders)
      .where(eq(transportOrders.companyId, companyId))
      .$dynamic();

    return query.orderBy(desc(transportOrders.createdAt));
  }

  async getTransportOrder(id: string, companyId: string) {
    const [order] = await db.select().from(transportOrders)
      .where(and(eq(transportOrders.id, id), eq(transportOrders.companyId, companyId)));
    return order;
  }

  async updateTransportOrder(id: string, companyId: string, data: Partial<InsertTransportOrder>) {
    const [order] = await db.update(transportOrders)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(transportOrders.id, id), eq(transportOrders.companyId, companyId)))
      .returning();
    return order;
  }

  async exportTransportOrder(id: string, companyId: string) {
    const [order] = await db.update(transportOrders)
      .set({ exportStatus: "exported", exportedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(transportOrders.id, id), eq(transportOrders.companyId, companyId)))
      .returning();

    if (order) {
      await this.createOrderEvent({
        companyId,
        entityType: "transport_order",
        entityId: id,
        eventType: "ORDER_EXPORTED",
        payload: { exportedAt: new Date().toISOString() },
      });
    }
    return order;
  }

  async getOrderStats(companyId: string) {
    const [totalRes] = await db.select({ cnt: count() }).from(transportOrders)
      .where(eq(transportOrders.companyId, companyId));
    const [approvedRes] = await db.select({ cnt: count() }).from(transportOrders)
      .where(and(eq(transportOrders.companyId, companyId), eq(transportOrders.status, "approved")));
    const [exportedRes] = await db.select({ cnt: count() }).from(transportOrders)
      .where(and(eq(transportOrders.companyId, companyId), eq(transportOrders.exportStatus, "exported")));
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const [weekRes] = await db.select({ cnt: count() }).from(transportOrders)
      .where(and(eq(transportOrders.companyId, companyId), sql`${transportOrders.createdAt} >= ${weekAgo}`));

    return {
      total: Number(totalRes.cnt),
      approved: Number(approvedRes.cnt),
      exported: Number(exportedRes.cnt),
      thisWeek: Number(weekRes.cnt),
    };
  }

  async getOrderEvents(companyId: string, entityId?: string) {
    const conditions = [eq(orderEvents.companyId, companyId)];
    if (entityId) conditions.push(eq(orderEvents.entityId, entityId));
    return db.select().from(orderEvents)
      .where(and(...conditions))
      .orderBy(desc(orderEvents.createdAt));
  }

  async createOrderEvent(data: InsertOrderEvent) {
    const [event] = await db.insert(orderEvents).values(data).returning();
    return event;
  }

  async getCompanyByIntakeToken(token: string) {
    const [c] = await db.select().from(companies).where(eq(companies.emailIntakeToken, token));
    return c;
  }

  async createEmailMessage(data: InsertEmailMessage) {
    const [msg] = await db.insert(emailMessages).values(data).returning();
    return msg;
  }

  async getEmailMessageById(id: string) {
    const [msg] = await db.select().from(emailMessages).where(eq(emailMessages.id, id));
    return msg;
  }

  async getEmailMessages(companyId: string, onlyOrders = true) {
    const conditions = [eq(emailMessages.companyId, companyId)];
    if (onlyOrders) {
      conditions.push(eq(emailMessages.isOrder, 1));
    }
    const msgs = await db.select().from(emailMessages)
      .where(and(...conditions))
      .orderBy(desc(emailMessages.receivedAt));

    const results = await Promise.all(msgs.map(async (msg) => {
      const [order] = await db.select().from(emailOrders).where(eq(emailOrders.emailMessageId, msg.id));
      let itemCount = 0;
      if (order) {
        const [countResult] = await db.select({ cnt: count() }).from(emailOrderItems).where(eq(emailOrderItems.orderId, order.id));
        itemCount = Number(countResult.cnt);
      }
      return { ...msg, order: order || undefined, itemCount };
    }));
    return results;
  }

  async getEmailMessageDetail(id: string, companyId: string) {
    const [msg] = await db.select().from(emailMessages)
      .where(and(eq(emailMessages.id, id), eq(emailMessages.companyId, companyId)));
    if (!msg) return undefined;

    const [order] = await db.select().from(emailOrders).where(eq(emailOrders.emailMessageId, msg.id));
    if (!order) return { ...msg, order: undefined };

    const items = await db.select().from(emailOrderItems).where(eq(emailOrderItems.orderId, order.id));
    return { ...msg, order: { ...order, items } };
  }

  async updateEmailMessageStatus(id: string, status: EmailMessage["status"]) {
    await db.update(emailMessages).set({ status }).where(eq(emailMessages.id, id));
  }

  async updateEmailMessageClassification(id: string, data: { isOrder: number; classificationReason: string }) {
    await db.update(emailMessages).set(data).where(eq(emailMessages.id, id));
  }

  async createEmailOrder(data: InsertEmailOrder) {
    const [order] = await db.insert(emailOrders).values(data).returning();
    return order;
  }

  async createEmailOrderItem(data: InsertEmailOrderItem) {
    const [item] = await db.insert(emailOrderItems).values(data).returning();
    return item;
  }

  async getEmailOrderItems(orderId: string) {
    return db.select().from(emailOrderItems).where(eq(emailOrderItems.orderId, orderId));
  }

  async createOrderAttachment(data: InsertOrderAttachment) {
    const [attachment] = await db.insert(orderAttachments).values(data).returning();
    return attachment;
  }

  async getAttachmentsByInboxItemId(inboxItemId: string, companyId: string) {
    const inboxItem = await this.getInboxItem(inboxItemId, companyId);
    if (!inboxItem) return [];

    return db.select({
      id: orderAttachments.id,
      inboxItemId: orderAttachments.inboxItemId,
      filename: orderAttachments.filename,
      contentType: orderAttachments.contentType,
      sizeBytes: orderAttachments.sizeBytes,
      content: orderAttachments.content,
      rawBase64: orderAttachments.rawBase64,
      createdAt: orderAttachments.createdAt,
    }).from(orderAttachments)
      .where(eq(orderAttachments.inboxItemId, inboxItemId))
      .orderBy(desc(orderAttachments.createdAt));
  }

  async getAttachmentById(id: string, companyId: string) {
    const [attachment] = await db.select().from(orderAttachments)
      .innerJoin(inboxItems, eq(orderAttachments.inboxItemId, inboxItems.id))
      .where(and(eq(orderAttachments.id, id), eq(inboxItems.companyId, companyId)));
    if (!attachment) return undefined;
    return attachment.order_attachments;
  }

  async getAttachmentsByTransportOrderId(orderId: string, companyId: string) {
    const events = await db.select().from(orderEvents)
      .where(and(
        eq(orderEvents.entityId, orderId),
        eq(orderEvents.companyId, companyId),
        eq(orderEvents.eventType, "ORDER_APPROVED")
      ));

    if (events.length === 0) return [];

    const payload = events[0].payload as any;
    const draftId = payload?.draftId;
    if (!draftId) return [];

    const [draft] = await db.select().from(orderDrafts).where(eq(orderDrafts.id, draftId));
    if (!draft) return [];

    return this.getAttachmentsByInboxItemId(draft.inboxItemId, companyId);
  }

  async seedDemoData() {
    const existing = await db.select().from(companies).where(eq(companies.slug, "translog-demo"));
    if (existing.length > 0) return;

    const bcrypt = await import("bcrypt");

    const [company] = await db.insert(companies).values({
      name: "TransLog s.r.o.",
      slug: "translog-demo",
      plan: "professional",
      emailIntakeToken: crypto.randomBytes(12).toString("hex"),
    }).returning();

    const hash = await bcrypt.default.hash("demo1234", 10);

    const [dispatcher] = await db.insert(users).values({
      companyId: company.id,
      email: "dispatcher@demo.cz",
      passwordHash: hash,
      name: "Jan Novák",
      role: "dispatcher",
    }).returning();

    await db.insert(users).values({
      companyId: company.id,
      email: "manager@demo.cz",
      passwordHash: hash,
      name: "Petra Svobodová",
      role: "manager",
    });

    const emailBodies = [
      {
        fromEmail: "objednavky@schenker.de",
        subject: "Objednávka přepravy - REF-2026-03-441",
        bodyText: `Dobrý den,

rádi bychom objednali přepravu zboží s následujícími parametry:

Zákazník: DB Schenker GmbH
Reference: REF-2026-03-441
Nakládka: Praha - Průmyslová 12, 19000 Praha 9
Vykládka: München - Industriestraße 45, 80939 München, DE
Datum nakládky: 15.03.2026
Datum vykládky: 16.03.2026
Zboží: Elektronické komponenty (nekřehké)
Počet palet: 12 EUR palet
Cena: 1.850 EUR
Požadavek na vozidlo: Plachta standard

V případě dotazů kontaktujte logistics@schenker.de

S pozdravem,
DB Schenker GmbH Logistics Team`,
      },
      {
        fromEmail: "transport@gefco.eu",
        subject: "Poptávka přepravy FCA Bratislava → Paris",
        bodyText: `Hallo,

wir benötigen einen Transport mit folgenden Details:

Kunde: GEFCO Europe SA
Ref.Nr.: GEF-2026-0892
Ladeort: Bratislava SK - Senecká cesta 1, 82104 Bratislava
Entladeort: Paris FR - Zone logistique Roissy, 95700 Roissy-en-France
Ladedatum: 18.03.2026 ab 07:00
Entladedatum: 19.03.2026 bis 14:00
Ware: Automobilteile (ADR frei)
Paletten: 16 Europaletten
Preis: 2.200 EUR
Fahrzeugtyp: Megatrailer bevorzugt

Bitte Bestätigung bis morgen.

Mit freundlichen Grüßen,
GEFCO Transport Team`,
      },
      {
        fromEmail: "logistics@rhenus.com",
        subject: "Transport order - Ostrava to Rotterdam",
        bodyText: `Dear Team,

Please find below our transport order:

Customer: Rhenus Logistics CZ
Order Reference: RHN-2026-1147
Loading: Ostrava CZ - Nošovická 1, 73951 Ostrava-Nošovice (Hyundai plant)
Unloading: Rotterdam NL - Maasvlakte terminal, Coloradoweg 35
Loading date: 20.03.2026 06:00-10:00
Unloading date: 21.03.2026 by 16:00
Cargo: Steel coils - heavy load (21 tons)
Pallets: N/A (coils on floor)
Price: 3.100 EUR
Vehicle: Flatbed or low-loader required

Please confirm ASAP.

Best regards,
Rhenus Logistics Operations`,
      },
    ];

    for (const emailData of emailBodies) {
      await db.insert(inboxItems).values({
        companyId: company.id,
        ...emailData,
        processingStatus: "new_inbox",
      });
    }

    const draftData = [
      {
        fromEmail: "expediton@dachser.com",
        subject: "Objednávka přepravy Brno - Wien REF-8821",
        bodyText: `Vážení,

objednáváme přepravu za těchto podmínek:
Zákazník: DACHSER Czech Republic a.s.
Reference: DACH-8821-2026
Nakládka: Brno - Skandinávská 2, 61300 Brno (areál skladu)
Vykládka: Wien AT - Laxenburger Str. 246, 1230 Wien
Datum nakládky: 14.03.2026
Datum vykládky: 14.03.2026 (denní jízda)
Zboží: Spotřební elektronika, balíky
Počet palet: 8 EUR palet
Cena: 750 EUR
Vozidlo: Dodávka nebo menší vozidlo stačí

Děkujeme, DACHSER Expedition`,
      },
    ];

    for (const emailData of draftData) {
      const [inboxItem] = await db.insert(inboxItems).values({
        companyId: company.id,
        ...emailData,
        processingStatus: "needs_review",
      }).returning();

      await db.insert(orderDrafts).values({
        companyId: company.id,
        inboxItemId: inboxItem.id,
        customerName: "DACHSER Czech Republic a.s.",
        pickupLocation: "Brno - Skandinávská 2, 61300 Brno",
        deliveryLocation: "Wien AT - Laxenburger Str. 246, 1230 Wien",
        loadingDate: "14.03.2026",
        unloadingDate: "14.03.2026",
        cargoDescription: "Spotřební elektronika, balíky",
        palletCount: 8,
        referenceNumber: "DACH-8821-2026",
        priceAmount: "750.00",
        priceCurrency: "EUR",
        vehicleRequirement: "Dodávka nebo menší vozidlo",
        aiConfidence: "0.92",
        aiWarnings: [],
        missingFields: [],
        reviewStatus: "pending",
      });
    }

    const [order1] = await db.insert(transportOrders).values({
      companyId: company.id,
      orderNumber: "TL-241801",
      customerName: "Kühne+Nagel spol. s r.o.",
      pickupLocation: "Plzeň - Domažlická 174, 31800 Plzeň",
      deliveryLocation: "Frankfurt DE - Cargo City Süd, 60549 Frankfurt",
      loadingDate: "10.03.2026",
      unloadingDate: "11.03.2026",
      cargoDescription: "Průmyslové díly, palety",
      palletCount: 20,
      referenceNumber: "KN-2026-5501",
      priceAmount: "1650.00",
      priceCurrency: "EUR",
      vehicleRequirement: "Plachta standard 13,6m",
      status: "approved",
      approvedBy: dispatcher.id,
      approvedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      exportStatus: "pending",
    }).returning();

    const [order2] = await db.insert(transportOrders).values({
      companyId: company.id,
      orderNumber: "TL-241756",
      customerName: "Geis CZ s.r.o.",
      pickupLocation: "České Budějovice - Rudolfovská 202",
      deliveryLocation: "Vídeň AT - Wiener Hafen, Freudenauer Hafenstr.",
      loadingDate: "08.03.2026",
      unloadingDate: "09.03.2026",
      cargoDescription: "Potravinářské zboží chlazené",
      palletCount: 14,
      referenceNumber: "GEIS-7734-CZ",
      priceAmount: "980.00",
      priceCurrency: "EUR",
      vehicleRequirement: "Chladírenské vozidlo -2°C až +4°C",
      status: "approved",
      approvedBy: dispatcher.id,
      approvedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
      exportStatus: "exported",
      exportedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    }).returning();

    await db.insert(orderEvents).values([
      {
        companyId: company.id,
        entityType: "transport_order",
        entityId: order1.id,
        eventType: "ORDER_APPROVED",
        payload: { orderNumber: "TL-241801" },
        createdBy: dispatcher.id,
      },
      {
        companyId: company.id,
        entityType: "transport_order",
        entityId: order2.id,
        eventType: "ORDER_APPROVED",
        payload: { orderNumber: "TL-241756" },
        createdBy: dispatcher.id,
      },
      {
        companyId: company.id,
        entityType: "transport_order",
        entityId: order2.id,
        eventType: "ORDER_EXPORTED",
        payload: { orderNumber: "TL-241756", exportedAt: new Date().toISOString() },
        createdBy: dispatcher.id,
      },
    ]);

    console.log("✅ Demo data seeded: TransLog s.r.o. | dispatcher@demo.cz / demo1234");
  }
}

export const storage = new DatabaseStorage();
