import { storage } from "../storage";
import { classifyEmail } from "./emailClassification";
import { extractOrderData } from "./orderExtraction";
import { extractTextFromAttachment } from "./attachmentExtraction";
import type { EmailMessage } from "@shared/schema";

export interface WebhookAttachment {
  filename: string;
  contentType: string;
  content: string;
}

export interface WebhookPayload {
  from: string;
  to: string;
  subject: string;
  text?: string;
  html?: string;
  attachments?: WebhookAttachment[];
}

export async function processEmailWebhook(
  emailMessageId: string,
  payload: WebhookPayload,
  inboxItemId?: string
): Promise<void> {
  try {
    const bodyText = payload.text || payload.html || "";

    const attachmentFilenames = payload.attachments?.map(a => a.filename) || [];

    const classification = await classifyEmail({
      subject: payload.subject || "",
      bodyText,
      attachments: attachmentFilenames,
    });

    await storage.updateEmailMessageClassification(emailMessageId, {
      isOrder: classification.isOrder ? 1 : 0,
      classificationReason: classification.reason,
    });

    if (!classification.isOrder) {
      await storage.updateEmailMessageStatus(emailMessageId, "ignored");
      return;
    }

    const targetInboxItemId = inboxItemId || emailMessageId;
    const attachmentTexts: string[] = [];

    if (payload.attachments && payload.attachments.length > 0) {
      for (const att of payload.attachments) {
        const rawBuffer = Buffer.from(att.content, "base64");
        const extractedText = await extractTextFromAttachment(att.contentType, rawBuffer);

        await storage.createOrderAttachment({
          inboxItemId: targetInboxItemId,
          filename: att.filename,
          contentType: att.contentType,
          sizeBytes: rawBuffer.length,
          content: extractedText,
          rawBase64: att.content,
        });

        if (extractedText) {
          attachmentTexts.push(extractedText);
        }
      }
    }

    const extracted = await extractOrderData({
      subject: payload.subject || "",
      fromEmail: payload.from || "",
      bodyText,
      attachmentTexts: attachmentTexts.length > 0 ? attachmentTexts : undefined,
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
