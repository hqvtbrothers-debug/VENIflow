import { ai } from "../ai";

export interface ClassificationInput {
  subject: string;
  bodyText: string;
  attachments?: string[];
}

export interface ClassificationResult {
  isOrder: boolean;
  reason: string;
}

export const CLASSIFICATION_PROMPT = `Jsi expert na klasifikaci emailů. Tvůj úkol je rozhodnout, zda email obsahuje objednávku (order) nebo ne.

PRAVIDLA:
- Za objednávku považuj: objednávky zboží, přepravní objednávky, nákupní objednávky, poptávky na konkrétní služby s cenou/množstvím
- NENÍ objednávka: newsletter, reklama, spam, interní komunikace bez objednávky, potvrzení platby, faktura bez objednávky
- Vrať platný JSON

SCHÉMA VÝSTUPU (vrať pouze JSON, nic jiného):
{
  "isOrder": true/false,
  "reason": "krátké zdůvodnění rozhodnutí"
}`;

export async function classifyEmail(input: ClassificationInput): Promise<ClassificationResult> {
  const userMessage = `Rozhodni, zda následující email obsahuje objednávku:

PŘEDMĚT: ${input.subject}
TĚLO EMAILU:
${input.bodyText}
${input.attachments?.length ? `\nPŘÍLOHY: ${input.attachments.join(", ")}` : ""}`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        { role: "user", parts: [{ text: CLASSIFICATION_PROMPT }] },
        { role: "model", parts: [{ text: "Rozumím. Klasifikuji email dle pravidel." }] },
        { role: "user", parts: [{ text: userMessage }] },
      ],
      config: {
        maxOutputTokens: 512,
        temperature: 0.1,
      },
    });

    const text = response.text || "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("AI nevrátila platný JSON pro klasifikaci");
    }

    const data = JSON.parse(jsonMatch[0]);
    return {
      isOrder: Boolean(data.isOrder),
      reason: String(data.reason || ""),
    };
  } catch (error) {
    console.error("Email classification error:", error);
    throw new Error(`Email classification failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}
