import Anthropic from '@anthropic-ai/sdk';
import { DrawingExtraction } from './types';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
});

const EXTRACTION_PROMPT = `You are an expert architect and civil engineer. Analyze this 2D engineering/architectural drawing and extract ALL information as structured JSON.

This could be ANY type of drawing — structural, architectural, master plan, floor plan, site layout, foundation, etc. Adapt your extraction accordingly.

Extract:
1. Drawing type (e.g., "Architectural Master Plan", "Structural Layout", "Floor Plan", "Site Plan", "Foundation Plan", etc.)
2. All components/spaces/rooms found with:
   - Name (e.g., "MHD Offices", "Main Rafter Beam", "Kitchen", etc.)
   - Type: Use the most appropriate from: beam, column, slab, footing, staircase, wall, other
     - For rooms/facilities/spaces, use "other" and include the function in the name
   - Profile if applicable (steel profiles like ISMB 200) or null
   - Dimensions — extract ANY dimensions visible (length, width, height, depth, area). If no exact dimensions are shown, estimate reasonable dimensions based on drawing scale and context. Use metres (m) as unit.
   - Quantity
   - Material — use the actual material if shown, or describe the component (e.g., "Building - Office", "Open Area", "Shelter Structure")
   - Grade if mentioned, or null
3. All materials mentioned with grades and specifications. If no specific materials shown, list building types found.
4. Extract ALL text notes, title block info, project title, drawing title, sheet number, date, client name, consultant name — put everything in notes array
5. Your confidence level (0-1) in extraction accuracy

IMPORTANT: Extract as many components as possible. For architectural/layout drawings, each room, building, facility, or labeled area is a component. Estimate dimensions if exact ones aren't shown.

Return ONLY valid JSON in this exact format:
{
  "drawing_type": "string",
  "components": [
    {
      "name": "string",
      "type": "beam|column|slab|footing|staircase|wall|other",
      "profile": "string or null",
      "dimensions": {
        "length": number or null,
        "width": number or null,
        "height": number or null,
        "depth": number or null,
        "diameter": number or null,
        "unit": "mm|m|ft|inch"
      },
      "quantity": number,
      "material": "string",
      "grade": "string or null"
    }
  ],
  "materials": [
    {
      "name": "string",
      "grade": "string",
      "specification": "string"
    }
  ],
  "notes": ["string"],
  "confidence": number
}`;

export async function extractFromDrawing(imageBase64: string, mimeType: string): Promise<DrawingExtraction> {
  const response = await anthropic.messages.create({
    model: 'claude-opus-4-6',
    max_tokens: 8192,
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: mimeType as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp',
              data: imageBase64,
            },
          },
          {
            type: 'text',
            text: EXTRACTION_PROMPT,
          },
        ],
      },
    ],
  });

  const textBlock = response.content.find(block => block.type === 'text');
  if (!textBlock || textBlock.type !== 'text') {
    throw new Error('No text response from Claude');
  }

  const jsonMatch = textBlock.text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('No JSON found in Claude response');
  }

  let jsonStr = jsonMatch[0];

  // Fix common JSON issues from Claude
  const tryParse = (str: string): DrawingExtraction | null => {
    try { return JSON.parse(str) as DrawingExtraction; } catch { return null; }
  };

  // Try as-is first
  let result = tryParse(jsonStr);
  if (result) return result;

  // Remove trailing commas
  jsonStr = jsonStr.replace(/,\s*([}\]])/g, '$1');
  result = tryParse(jsonStr);
  if (result) return result;

  // If truncated, progressively close open brackets
  for (let attempt = 0; attempt < 20; attempt++) {
    const opens = (jsonStr.match(/\[/g) || []).length - (jsonStr.match(/\]/g) || []).length;
    const braces = (jsonStr.match(/\{/g) || []).length - (jsonStr.match(/\}/g) || []).length;
    if (opens <= 0 && braces <= 0) break;

    // Remove any trailing incomplete entry (partial key/value)
    jsonStr = jsonStr.replace(/,\s*"[^"]*"?\s*:?\s*[^}\]]*$/, '');
    jsonStr = jsonStr.replace(/,\s*\{[^}]*$/, '');
    jsonStr = jsonStr.replace(/,\s*$/, '');

    // Close brackets
    if (opens > 0) jsonStr += ']';
    else if (braces > 0) jsonStr += '}';

    result = tryParse(jsonStr);
    if (result) return result;
  }

  throw new Error('Failed to parse Claude JSON response');
}
