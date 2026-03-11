export async function extractTextFromAttachment(
  contentType: string,
  buffer: Buffer
): Promise<string | null> {
  try {
    if (contentType === "application/pdf") {
      const pdfParse = (await import("pdf-parse")).default;
      const pdfData = await pdfParse(buffer);
      return pdfData.text?.trim() || null;
    }

    if (
      contentType === "text/plain" ||
      contentType === "text/csv" ||
      contentType === "text/html"
    ) {
      return buffer.toString("utf-8").trim() || null;
    }

    if (
      contentType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      contentType === "application/msword"
    ) {
      return null;
    }

    if (
      contentType === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
      contentType === "application/vnd.ms-excel"
    ) {
      return null;
    }

    return null;
  } catch (error) {
    console.error(`Failed to extract text from attachment (${contentType}):`, error);
    return null;
  }
}
