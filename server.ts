import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';

const PORT = 3000;
const app = express();
app.use(express.json({ limit: '4mb' }));

const geminiApiKey = process.env.GEMINI_API_KEY;
const ai = geminiApiKey
  ? new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

/**
 * Strips any unsafe SVG tags/attributes before turning vector output into a data URL.
 */
function sanitizeSvg(rawSvg: string): string {
  let svg = rawSvg.trim();
  // Remove markdown fences if model included them
  svg = svg.replace(/^```(?:svg|xml)?\s*/i, '').replace(/\s*```$/i, '').trim();

  const startIdx = svg.indexOf('<svg');
  const endIdx = svg.lastIndexOf('</svg>');
  if (startIdx === -1 || endIdx === -1) {
    throw new Error('AI response did not contain valid SVG artwork.');
  }
  svg = svg.slice(startIdx, endIdx + 6);

  // Strip dangerous tags
  svg = svg.replace(/<(script|foreignObject|iframe|object|embed|link|style|audio|video)[\s\S]*?<\/\1>/gi, '');
  svg = svg.replace(/<(script|foreignObject|iframe|object|embed|link|image|feImage)[^>]*\/?>/gi, '');
  // Strip inline event handlers and javascript: URLs
  svg = svg.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  svg = svg.replace(/(href|xlink:href)\s*=\s*(?:"[^"]*"|'[^']*')/gi, '');
  // Ensure xmlns and white background safety
  if (!/xmlns\s*=/i.test(svg)) {
    svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  if (!/viewBox\s*=/i.test(svg)) {
    svg = svg.replace('<svg', '<svg viewBox="0 0 512 512"');
  }
  return svg;
}

app.post('/api/ai/generate-tattoo', async (req, res) => {
  try {
    const {
      prompt,
      style = 'Fine Line',
      placement = 'Forearm',
      complexity = 'Balanced',
      language = 'fil',
    } = req.body ?? {};

    if (typeof prompt !== 'string' || prompt.trim().length < 3) {
      res.status(400).json({
        error:
          language === 'fil'
            ? 'Maglagay ng maikling description ng tattoo design (hindi bababa sa 3 letra).'
            : 'Please enter a short tattoo design description (at least 3 characters).',
      });
      return;
    }

    if (!ai) {
      res.status(503).json({
        error:
          language === 'fil'
            ? 'Hindi pa naka-set up ang Gemini AI key sa server. Pakitingnan ang Settings > Secrets.'
            : 'Gemini API key is not configured on the server. Please check Settings > Secrets.',
      });
      return;
    }

    const langInstruction =
      language === 'fil'
        ? 'Write title, description, stencilTip, and epsonTip in clear, natural Filipino (Taglish is fine for technical print terms like Grayscale, Plain Paper, A4, DPI).'
        : 'Write title, description, stencilTip, and epsonTip in concise, clear English.';

    const complexityInstruction =
      complexity === 'Simple'
        ? 'Use 18 to 32 clean, bold minimalist SVG elements with generous negative space, ideal for small 5-8 cm stencils.'
        : complexity === 'Intricate'
          ? 'Use 55 to 95 detailed symmetrical or organic SVG paths, fine hatching lines, stipple dot clusters (small circles), and layered ornaments.'
          : 'Use 35 to 60 balanced SVG paths, crisp contours, subtle geometric or dot accents, and clean tattoo-ready proportions.';

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: `You are a master tattoo flash artist and SVG vector illustrator specializing in clean, stencil-ready black-ink tattoo designs designed to print razor-sharp on an Epson L3210 EcoTank printer or thermal stencil printer.

Design rules for the "svg" field:
- Return a complete standalone <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"> element.
- First child MUST be <rect width="512" height="512" fill="#FFFFFF"/>.
- Use ONLY pure crisp black ink (#111111 or #000000) and white (#FFFFFF) for tattoo artwork. NO colors, NO gradients, NO blur filters, NO external images, NO scripts, NO text tags unless the prompt explicitly asks for lettering.
- Center the composition generously inside x: 48..464, y: 48..464 so nothing clips at the edges.
- Use elegant, well-crafted Bezier curves (<path d="M... C... Q...">), clean shapes (<circle>, <ellipse>, <line>, <polygon>, <polyline>, <g transform="...">), varied stroke-width (1.2 to 5.5), stroke-linecap="round", stroke-linejoin="round".
- ${complexityInstruction}
- Make the artwork genuinely recognizable, artistic, balanced, and aesthetically modern like real studio tattoo flash.
- ${langInstruction}`,
      input: `Create a unique modern tattoo stencil design.\nConcept: ${prompt.trim()}\nStyle: ${style}\nTarget Body Placement: ${placement}\nComplexity: ${complexity}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string', description: 'Short 2-5 word title for the tattoo design.' },
            description: { type: 'string', description: '1 short sentence describing the artwork.' },
            suggestedWidthCm: { type: 'number', description: 'Recommended physical width in cm (4 to 22).' },
            suggestedHeightCm: { type: 'number', description: 'Recommended physical height in cm (4 to 28).' },
            stencilTip: { type: 'string', description: '1 concise tip for clean stencil transfer and line weight.' },
            epsonTip: { type: 'string', description: '1 concise print recommendation for Epson L3210.' },
            svg: { type: 'string', description: 'Complete pure black-on-white SVG markup.' },
          },
          required: ['title', 'description', 'suggestedWidthCm', 'suggestedHeightCm', 'stencilTip', 'epsonTip', 'svg'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      throw new Error('No output returned from AI model.');
    }

    const parsed = JSON.parse(rawText);
    const safeSvg = sanitizeSvg(String(parsed.svg ?? ''));
    const dataUrl = `data:image/svg+xml;base64,${Buffer.from(safeSvg, 'utf-8').toString('base64')}`;

    res.json({
      title: String(parsed.title || prompt.trim().slice(0, 32)),
      description: String(parsed.description || ''),
      suggestedWidthCm: Math.max(3, Math.min(25, Number(parsed.suggestedWidthCm) || 12)),
      suggestedHeightCm: Math.max(3, Math.min(35, Number(parsed.suggestedHeightCm) || 15)),
      stencilTip: String(parsed.stencilTip || ''),
      epsonTip: String(parsed.epsonTip || ''),
      svgDataUrl: dataUrl,
      style,
      placement,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    console.error('AI tattoo generation failed:', message);
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TintaPrint Studio server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
