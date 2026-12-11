import * as pdfjsLib from 'pdfjs-dist';

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

const TEXT_EXTENSIONS = ['.txt', '.md', '.csv', '.json'];

/**
 * Extract plain text across all pages of a PDF ArrayBuffer using pdf.js.
 */
export async function extractPdfText(arrayBuffer: ArrayBuffer): Promise<string> {
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pages: string[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const strings = content.items.map((item: unknown) => {
      if (typeof item === 'object' && item !== null && 'str' in item) {
        return String((item as { str: unknown }).str);
      }
      return '';
    });
    pages.push(strings.join(' '));
  }

  return pages.join('\n\n');
}

/**
 * Extract readable text from an uploaded PDF or plain-text document.
 */
export async function extractDocumentText(file: File): Promise<string> {
  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith('.pdf') || file.type === 'application/pdf') {
    const arrayBuffer = await file.arrayBuffer();
    const text = await extractPdfText(arrayBuffer);
    if (!text.trim()) {
      throw new Error('Could not extract text from this PDF. It may be scanned or image-based.');
    }
    return text;
  }

  const isSupportedText =
    TEXT_EXTENSIONS.some((ext) => lowerName.endsWith(ext)) ||
    file.type.startsWith('text/') ||
    file.type === 'application/json';

  if (!isSupportedText) {
    throw new Error('Unsupported file format. Please upload a .pdf, .txt, .md, .csv, or .json file.');
  }

  const text = await file.text();
  if (!text.trim()) {
    throw new Error('The selected file is empty.');
  }
  return text;
}
