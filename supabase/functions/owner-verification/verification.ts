// Lógica pura de la verificación de identidad. Sin dependencias de Deno ni URLs remotas,
// para poder probarla con Vitest (test/supabase/functions/verification.test.ts).

export type Verdict = 'ok' | 'warn' | 'fail'
export type AiResult = Record<string, unknown>

// Groq: qwen3.8-27b es el modelo de visión documentado (hasta 3 imágenes, JSON mode con imágenes).
// qwen3.6-27b queda solo como respaldo: su ficha no lista visión.
export const VISION_MODEL = 'qwen/qwen3.8-27b'
export const VISION_MODEL_FALLBACK = 'qwen/qwen3.6-27b'
export const MAX_VISION_IMAGES = 3

export interface InlineImage { mime: string; data: string }

interface VisionPart { type: 'text' | 'image_url'; text?: string; image_url?: { url: string } }
export interface VisionRequest {
  model: string
  messages: [{ role: 'system'; content: string }, { role: 'user'; content: VisionPart[] }]
  max_tokens: number
  temperature: number
  response_format: { type: 'json_object' }
  reasoning_effort?: 'none'
}

// Los modelos con razonamiento pueden devolver <think>…</think> dentro del contenido; con llaves adentro
// confunden al parser de JSON. Se quita el bloque cerrado y también el que quedó sin cerrar por falta de tokens.
export function stripReasoning(text: string): string {
  return text.replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/<think>[\s\S]*$/i, '').trim()
}

// Extrae el primer objeto JSON balanceado (los modelos a veces lo envuelven en prosa o ```).
export function extractJson(text: string): AiResult | null {
  const clean = stripReasoning(text ?? '')
  const start = clean.indexOf('{')
  if (start === -1) return null
  let depth = 0
  for (let i = start; i < clean.length; i++) {
    if (clean[i] === '{') depth++
    else if (clean[i] === '}') {
      depth--
      if (depth === 0) {
        try { return JSON.parse(clean.slice(start, i + 1)) as AiResult } catch { return null }
      }
    }
  }
  return null
}

// Pedido a Groq. `reasoning: false` es el reintento sin parámetros de razonamiento, por si el modelo los rechaza.
export function buildVisionRequest(model: string, system: string, prompt: string, images: InlineImage[], reasoning = true): VisionRequest {
  const parts: VisionPart[] = [{ type: 'text', text: `${prompt}\n\nResponde SOLO con JSON válido, sin texto adicional ni \`\`\`.` }]
  for (const img of images.slice(0, MAX_VISION_IMAGES)) {
    parts.push({ type: 'image_url', image_url: { url: `data:${img.mime};base64,${img.data}` } })
  }
  const body: VisionRequest = {
    model,
    messages: [{ role: 'system', content: system }, { role: 'user', content: parts }],
    max_tokens: 800,
    temperature: 0.1,
    response_format: { type: 'json_object' },
  }
  if (reasoning) body.reasoning_effort = 'none'
  return body
}

export interface IdentityVerdict {
  verdict: Verdict
  message: string
  extracted: Record<string, unknown>
  aiScore: number | null
}

const num = (v: unknown) => { const n = Number(v ?? 0); return Number.isFinite(n) ? n : 0 }

// Convierte el resultado crudo de la IA en un veredicto con mensaje para el usuario.
// Si la IA no estuvo disponible (result === null) NO se culpa a las fotos: va a revisión manual ('warn').
export function identityVerdict(result: AiResult | null, claimedName: string): IdentityVerdict {
  if (!result) {
    return {
      verdict: 'warn',
      message: 'Ahora mismo no podemos revisar tus fotos de forma automática. Igual puedes enviarlas: las revisará una persona de nuestro equipo.',
      extracted: { claimedName, manualReview: true },
      aiScore: null,
    }
  }
  const fm = num(result.faceMatch), lv = num(result.liveness)
  const realId = result.isRealId === true
  const readable = result.readable === true
  const nameMatches = result.nameMatches === true
  const extracted = {
    claimedName,
    nameMatches: result.nameMatches ?? null,
    faceMatch: result.faceMatch ?? null,
    liveness: result.liveness ?? null,
    isRealId: result.isRealId ?? null,
    readable: result.readable ?? null,
  }
  const aiScore = Math.round((fm * 0.6 + lv * 0.4) * 100) / 100

  const problems: string[] = []
  if (!realId || !readable) problems.push('no pudimos leer con claridad tu carnet (sube una foto nítida del CI)')
  else if (!nameMatches) problems.push('el nombre que ingresaste no coincide con el de tu carnet')
  if (fm < 0.45) problems.push('tu selfie no coincide con la foto del carnet')
  if (lv < 0.45) problems.push('la selfie parece una foto de pantalla o impresa; tómate una en vivo')

  if (problems.length) {
    return { verdict: 'fail', message: 'No podemos continuar: ' + problems.join('; ') + '. Corrige y vuelve a intentar.', extracted, aiScore }
  }
  return { verdict: 'ok', message: 'Verificamos que tu nombre y tu rostro coinciden con tu carnet. Puedes enviar a revisión.', extracted, aiScore }
}

