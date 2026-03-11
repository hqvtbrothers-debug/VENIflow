import { ai } from "../ai";
import { z } from "zod";

export interface OrderExtractionInput {
  subject: string;
  fromEmail: string;
  bodyText: string;
  attachmentTexts?: string[];
}

const orderItemSchema = z.object({
  name: z.string().default("Položka"),
  quantity: z.number().default(1),
  unitPrice: z.union([z.string(), z.number(), z.null()]).optional().default(null),
  totalPrice: z.union([z.string(), z.number(), z.null()]).optional().default(null),
});

const orderSchema = z.object({
  orderNumber: z.union([z.string(), z.null()]).optional().default(null),
  customerName: z.union([z.string(), z.null()]).optional().default(null),
  customerEmail: z.union([z.string(), z.null()]).optional().default(null),
  totalAmount: z.union([z.string(), z.number(), z.null()]).optional().default(null),
  currency: z.union([z.string(), z.null()]).optional().default("EUR"),
  items: z.array(orderItemSchema).optional().default([]),
});

export interface ExtractedOrderItem {
  name: string;
  quantity: number;
  unitPrice: string | null;
  totalPrice: string | null;
}

export interface ExtractedOrder {
  orderNumber: string | null;
  customerName: string | null;
  customerEmail: string | null;
  totalAmount: string | null;
  currency: string | null;
  items: ExtractedOrderItem[];
}

export const ORDER_EXTRACTION_PROMPT = `Jsi expert na extrakci objednávkových dat z emailů. Extrahuj strukturovaná data objednávky.

PRAVIDLA:
- Extrahuj pouze to, co je explicitně uvedeno v textu
- Pokud nejsou jednotlivé položky jasně rozlišeny, vytvoř jednu souhrnnou položku z popisu zboží/nákladu
- NIKDY nevymýšlej data, která nejsou v emailu
- Vždy vrať platný JSON dle schématu

SCHÉMA VÝSTUPU (vrať pouze JSON, nic jiného):
{
  "orderNumber": "string nebo null (referenční číslo objednávky)",
  "customerName": "string nebo null",
  "customerEmail": "string nebo null",
  "totalAmount": "string nebo null (pouze číslo bez měny)",
  "currency": "string nebo null (EUR, CZK, USD atd.)",
  "items": [
    {
      "name": "popis položky",
      "quantity": 1,
      "unitPrice": "string nebo null",
      "totalPrice": "string nebo null"
    }
  ]
}`;

export async function extractOrderData(input: OrderExtractionInput): Promise<ExtractedOrder> {
  let attachmentSection = "";
  if (input.attachmentTexts && input.attachmentTexts.length > 0) {
    attachmentSection = "\n\nTEXT Z PŘÍLOH:\n" + input.attachmentTexts.map((t, i) => `--- Příloha ${i + 1} ---\n${t}`).join("\n\n");
  }

  const userMessage = `Extrahuj data objednávky z tohoto emailu:

OD: ${input.fromEmail}
PŘEDMĚT: ${input.subject}
TĚLO EMAILU:
${input.bodyText}${attachmentSection}`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        { role: "user", parts: [{ text: ORDER_EXTRACTION_PROMPT }] },
        { role: "model", parts: [{ text: "Rozumím. Extrahuji objednávková data dle schématu." }] },
        { role: "user", parts: [{ text: userMessage }] },
      ],
      config: {
        maxOutputTokens: 2048,
        temperature: 0.1,
      },
    });

    const text = response.text || "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("AI nevrátila platný JSON pro extrakci");
    }

    const rawData: unknown = JSON.parse(jsonMatch[0]);
    const data = orderSchema.parse(rawData);
    return {
      orderNumber: data.orderNumber,
      customerName: data.customerName,
      customerEmail: data.customerEmail ?? input.fromEmail,
      totalAmount: data.totalAmount != null ? String(data.totalAmount) : null,
      currency: data.currency ?? "EUR",
      items: data.items.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        unitPrice: item.unitPrice != null ? String(item.unitPrice) : null,
        totalPrice: item.totalPrice != null ? String(item.totalPrice) : null,
      })),
    };
  } catch (error) {
    console.error("Order extraction error:", error);
    throw new Error(`Order extraction failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}
