import { storage } from "../storage";
import { classifyEmail } from "./emailClassification";
import { extractOrderData } from "./orderExtraction";
import type { EmailMessage } from "@shared/schema";

export interface WebhookPayload {
  from: string;
  to: string;
  subject: string;
  text?: string;
  html?: string;
  attachments?: string[];
}

export async function processEmailWebhook(
  emailMessageId: string,
  payload: WebhookPayload
): Promise<void> {
  try {
    const bodyText = payload.text || payload.html || "";

    const classification = await classifyEmail({
      subject: payload.subject || "",
      bodyText,
      attachments: payload.attachments,
    });

    await storage.updateEmailMessageClassification(emailMessageId, {
      isOrder: classification.isOrder ? 1 : 0,
      classificationReason: classification.reason,
    });

    if (!classification.isOrder) {
      await storage.updateEmailMessageStatus(emailMessageId, "ignored");
      return;
    }

    const extracted = await extractOrderData({
      subject: payload.subject || "",
      fromEmail: payload.from || "",
      bodyText,
    });

    const emailMessage = await storage.getEmailMessageById(emailMessageId);
    if (!emailMessage) return;

    const order = await storage.createEmailOrder({
      companyId: emailMessage.companyId,
      emailMessageId,
      orderNumber: extracted.orderNumber,
      customerName: extracted.customerName,
      customerEmail: extracted.customerEmail,
      totalAmount: extracted.totalAmount,
      currency: extracted.currency || "EUR",
    });

    if (extracted.items.length > 0) {
      for (const item of extracted.items) {
        await storage.createEmailOrderItem({
          orderId: order.id,
          name: item.name,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.totalPrice,
        });
      }
    }

    await storage.updateEmailMessageStatus(emailMessageId, "processed");
  } catch (error) {
    console.error("Email processing error:", error);
    await storage.updateEmailMessageStatus(emailMessageId, "failed");
  }
}
