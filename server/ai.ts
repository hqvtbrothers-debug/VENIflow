import { GoogleGenAI } from "@google/genai";

export const ai = new GoogleGenAI({
  apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY,
  httpOptions: {
    apiVersion: "",
    baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL,
  },
});

export interface ExtractedOrderData {
  customerName: string | null;
  pickupLocation: string | null;
  deliveryLocation: string | null;
  loadingDate: string | null;
  unloadingDate: string | null;
  cargoDescription: string | null;
  palletCount: number | null;
  referenceNumber: string | null;
  priceAmount: string | null;
  priceCurrency: string | null;
  vehicleRequirement: string | null;
  notes: string | null;
  aiConfidence: number;
  aiWarnings: string[];
  missingFields: string[];
}

const SYSTEM_PROMPT = `Jsi expert na extrakci dat z přepravních emailů. Tvůj úkol je extrahovat strukturovaná data objednávky z emailu.

PRAVIDLA:
- Extrahuj pouze to, co je explicitně uvedeno nebo rozumně odvoditelné z textu
- Pokud si nejsi jistý hodnotou, vrať null
- NIKDY nevymýšlej data, která nejsou v emailu
- Vždy vrať platný JSON dle schématu
- Označ chybějící povinná pole v poli missingFields
- Přidej varování do aiWarnings pokud jsou data nejasná nebo neúplná

POVINNÁ POLE (vrať do missingFields pokud chybí):
- customerName
- pickupLocation  
- deliveryLocation
- loadingDate

SCHÉMA VÝSTUPU (vrať pouze JSON, nic jiného):
{
  "customerName": "string nebo null",
  "pickupLocation": "string nebo null",
  "deliveryLocation": "string nebo null", 
  "loadingDate": "string nebo null (DD.MM.YYYY nebo jiný formát z emailu)",
  "unloadingDate": "string nebo null",
  "cargoDescription": "string nebo null",
  "palletCount": "číslo nebo null",
  "referenceNumber": "string nebo null",
  "priceAmount": "string nebo null (pouze číslo bez měny)",
  "priceCurrency": "string nebo null (EUR, CZK, USD atd.)",
  "vehicleRequirement": "string nebo null",
  "notes": "string nebo null (ostatní důležité info)",
  "aiConfidence": "číslo 0.0-1.0 (tvoje celková jistota)",
  "aiWarnings": ["pole varování jako string"],
  "missingFields": ["pole chybějících povinných polí jako string"]
}`;

export async function extractOrderFromEmail(
  subject: string,
  fromEmail: string,
  bodyText: string
): Promise<ExtractedOrderData> {
  const userMessage = `Extrahuj data objednávky z tohoto emailu:

OD: ${fromEmail}
PŘEDMĚT: ${subject}
TĚLO EMAILU:
${bodyText}`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        { role: "user", parts: [{ text: SYSTEM_PROMPT }] },
        { role: "model", parts: [{ text: "Rozumím. Budu extrahovat data dle schématu a pravidel." }] },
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
      throw new Error("AI nevrátila platný JSON");
    }

    const data = JSON.parse(jsonMatch[0]) as ExtractedOrderData;

    return {
      customerName: data.customerName ?? null,
      pickupLocation: data.pickupLocation ?? null,
      deliveryLocation: data.deliveryLocation ?? null,
      loadingDate: data.loadingDate ?? null,
      unloadingDate: data.unloadingDate ?? null,
      cargoDescription: data.cargoDescription ?? null,
      palletCount: typeof data.palletCount === "number" ? data.palletCount : null,
      referenceNumber: data.referenceNumber ?? null,
      priceAmount: data.priceAmount ? String(data.priceAmount) : null,
      priceCurrency: data.priceCurrency ?? null,
      vehicleRequirement: data.vehicleRequirement ?? null,
      notes: data.notes ?? null,
      aiConfidence: typeof data.aiConfidence === "number" ? Math.min(1, Math.max(0, data.aiConfidence)) : 0.5,
      aiWarnings: Array.isArray(data.aiWarnings) ? data.aiWarnings : [],
      missingFields: Array.isArray(data.missingFields) ? data.missingFields : [],
    };
  } catch (error) {
    console.error("AI extraction error:", error);
    return {
      customerName: null,
      pickupLocation: null,
      deliveryLocation: null,
      loadingDate: null,
      unloadingDate: null,
      cargoDescription: null,
      palletCount: null,
      referenceNumber: null,
      priceAmount: null,
      priceCurrency: null,
      vehicleRequirement: null,
      notes: null,
      aiConfidence: 0,
      aiWarnings: ["Chyba při AI extrakci — zkontrolujte data ručně"],
      missingFields: ["customerName", "pickupLocation", "deliveryLocation", "loadingDate"],
    };
  }
}
