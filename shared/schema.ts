import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, numeric, timestamp, jsonb, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const processingStatusEnum = pgEnum("processing_status", [
  "new_inbox", "parsing", "needs_review", "ready_for_approval", "error"
]);

export const reviewStatusEnum = pgEnum("review_status", [
  "pending", "approved", "rejected"
]);

export const orderStatusEnum = pgEnum("order_status", [
  "approved", "exported", "cancelled"
]);

export const exportStatusEnum = pgEnum("export_status", [
  "pending", "exported", "failed"
]);

export const userRoleEnum = pgEnum("user_role", [
  "dispatcher", "manager", "admin"
]);

export const emailMessageStatusEnum = pgEnum("email_message_status", [
  "processed", "ignored", "failed"
]);

export const companies = pgTable("companies", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  plan: text("plan").notNull().default("starter"),
  emailIntakeToken: varchar("email_intake_token").unique(),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyId: varchar("company_id").notNull().references(() => companies.id),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  role: userRoleEnum("role").notNull().default("dispatcher"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const inboxItems = pgTable("inbox_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyId: varchar("company_id").notNull().references(() => companies.id),
  fromEmail: text("from_email"),
  subject: text("subject"),
  bodyText: text("body_text").notNull(),
  receivedAt: timestamp("received_at").notNull().default(sql`now()`),
  processingStatus: processingStatusEnum("processing_status").notNull().default("new_inbox"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const orderDrafts = pgTable("order_drafts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyId: varchar("company_id").notNull().references(() => companies.id),
  inboxItemId: varchar("inbox_item_id").notNull().references(() => inboxItems.id),
  customerName: text("customer_name"),
  pickupLocation: text("pickup_location"),
  deliveryLocation: text("delivery_location"),
  loadingDate: text("loading_date"),
  unloadingDate: text("unloading_date"),
  cargoDescription: text("cargo_description"),
  palletCount: integer("pallet_count"),
  referenceNumber: text("reference_number"),
  priceAmount: numeric("price_amount", { precision: 10, scale: 2 }),
  priceCurrency: text("price_currency"),
  vehicleRequirement: text("vehicle_requirement"),
  notes: text("notes"),
  aiConfidence: numeric("ai_confidence", { precision: 4, scale: 3 }),
  aiWarnings: jsonb("ai_warnings").$type<string[]>(),
  missingFields: jsonb("missing_fields").$type<string[]>(),
  reviewStatus: reviewStatusEnum("review_status").notNull().default("pending"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const transportOrders = pgTable("transport_orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyId: varchar("company_id").notNull().references(() => companies.id),
  orderNumber: text("order_number").notNull(),
  customerName: text("customer_name").notNull(),
  pickupLocation: text("pickup_location").notNull(),
  deliveryLocation: text("delivery_location").notNull(),
  loadingDate: text("loading_date"),
  unloadingDate: text("unloading_date"),
  cargoDescription: text("cargo_description"),
  palletCount: integer("pallet_count"),
  referenceNumber: text("reference_number"),
  priceAmount: numeric("price_amount", { precision: 10, scale: 2 }),
  priceCurrency: text("price_currency").default("EUR"),
  vehicleRequirement: text("vehicle_requirement"),
  notes: text("notes"),
  status: orderStatusEnum("status").notNull().default("approved"),
  approvedBy: varchar("approved_by").references(() => users.id),
  approvedAt: timestamp("approved_at"),
  exportStatus: exportStatusEnum("export_status").notNull().default("pending"),
  exportedAt: timestamp("exported_at"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const orderEvents = pgTable("order_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyId: varchar("company_id").notNull().references(() => companies.id),
  entityType: text("entity_type").notNull(),
  entityId: varchar("entity_id").notNull(),
  eventType: text("event_type").notNull(),
  payload: jsonb("payload"),
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const emailMessages = pgTable("email_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyId: varchar("company_id").notNull().references(() => companies.id),
  fromEmail: text("from_email"),
  toEmail: text("to_email"),
  subject: text("subject"),
  bodyText: text("body_text"),
  bodyHtml: text("body_html"),
  isOrder: integer("is_order"),
  classificationReason: text("classification_reason"),
  status: emailMessageStatusEnum("status").notNull().default("processed"),
  rawPayloadRef: text("raw_payload_ref"),
  receivedAt: timestamp("received_at").notNull().default(sql`now()`),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const emailOrders = pgTable("email_orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyId: varchar("company_id").notNull().references(() => companies.id),
  emailMessageId: varchar("email_message_id").notNull().references(() => emailMessages.id),
  orderNumber: text("order_number"),
  customerName: text("customer_name"),
  customerEmail: text("customer_email"),
  totalAmount: numeric("total_amount", { precision: 12, scale: 2 }),
  currency: text("currency").default("EUR"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const emailOrderItems = pgTable("email_order_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: varchar("order_id").notNull().references(() => emailOrders.id),
  name: text("name").notNull(),
  quantity: integer("quantity").notNull().default(1),
  unitPrice: numeric("unit_price", { precision: 10, scale: 2 }),
  totalPrice: numeric("total_price", { precision: 10, scale: 2 }),
});

export const orderAttachments = pgTable("order_attachments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  inboxItemId: varchar("inbox_item_id").notNull().references(() => inboxItems.id),
  filename: text("filename").notNull(),
  contentType: text("content_type").notNull(),
  sizeBytes: integer("size_bytes"),
  content: text("content"),
  rawBase64: text("raw_base64"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const insertCompanySchema = createInsertSchema(companies).omit({ id: true, createdAt: true });
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertInboxItemSchema = createInsertSchema(inboxItems).omit({ id: true, createdAt: true });
export const insertOrderDraftSchema = createInsertSchema(orderDrafts).omit({ id: true, createdAt: true, updatedAt: true });
export const insertTransportOrderSchema = createInsertSchema(transportOrders).omit({ id: true, createdAt: true, updatedAt: true });
export const insertOrderEventSchema = createInsertSchema(orderEvents).omit({ id: true, createdAt: true });
export const insertEmailMessageSchema = createInsertSchema(emailMessages).omit({ id: true, createdAt: true });
export const insertEmailOrderSchema = createInsertSchema(emailOrders).omit({ id: true, createdAt: true });
export const insertEmailOrderItemSchema = createInsertSchema(emailOrderItems).omit({ id: true });
export const insertOrderAttachmentSchema = createInsertSchema(orderAttachments).omit({ id: true, createdAt: true });

export type Company = typeof companies.$inferSelect;
export type InsertCompany = z.infer<typeof insertCompanySchema>;
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type InboxItem = typeof inboxItems.$inferSelect;
export type InsertInboxItem = z.infer<typeof insertInboxItemSchema>;
export type OrderDraft = typeof orderDrafts.$inferSelect;
export type InsertOrderDraft = z.infer<typeof insertOrderDraftSchema>;
export type TransportOrder = typeof transportOrders.$inferSelect;
export type InsertTransportOrder = z.infer<typeof insertTransportOrderSchema>;
export type OrderEvent = typeof orderEvents.$inferSelect;
export type InsertOrderEvent = z.infer<typeof insertOrderEventSchema>;
export type EmailMessage = typeof emailMessages.$inferSelect;
export type InsertEmailMessage = z.infer<typeof insertEmailMessageSchema>;
export type EmailOrder = typeof emailOrders.$inferSelect;
export type InsertEmailOrder = z.infer<typeof insertEmailOrderSchema>;
export type EmailOrderItem = typeof emailOrderItems.$inferSelect;
export type InsertEmailOrderItem = z.infer<typeof insertEmailOrderItemSchema>;
export type OrderAttachment = typeof orderAttachments.$inferSelect;
export type InsertOrderAttachment = z.infer<typeof insertOrderAttachmentSchema>;

export { conversations, messages } from "./models/chat";
