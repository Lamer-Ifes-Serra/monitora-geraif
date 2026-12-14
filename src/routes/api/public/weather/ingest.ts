import { createFileRoute } from '@tanstack/react-router'
import { timingSafeEqual } from 'crypto'
import { parseWeatherText } from '@/lib/weather-ingest'

/**
 * Entrada de dados da estação meteorológica.
 *
 * A ponte externa (que lê o FTP do datalogger) envia o TXT aqui por HTTPS:
 *   POST /api/public/weather/ingest
 *   header: x-ingest-token: <WEATHER_INGEST_TOKEN>
 *   body: conteúdo do TXT (text/plain) ou JSON { "content": "...", "filename": "..." }
 *
 * Resposta: { received, inserted, duplicates, invalid, sampleErrors }
 */
export const Route = createFileRoute('/api/public/weather/ingest')({
  server: {
    handlers: {
      // Marco de sincronização: devolve o último arquivo/leitura gravados (para a ponte buscar pendências)
      GET: async ({ request }) => {
        const token = process.env['WEATHER_INGEST_TOKEN']
        if (!token) return new Response('Token de ingestão não configurado no servidor', { status: 500 })
        const provided =
          request.headers.get('x-ingest-token') ??
          request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ??
          ''
        const a = Buffer.from(provided)
        const b = Buffer.from(token)
        if (a.length !== b.length || !timingSafeEqual(a, b)) {
          return new Response('Token inválido', { status: 401 })
        }
        const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
        const { data, error } = await supabaseAdmin
          .from('weather_readings')
          .select('reading_at, source_file')
          .not('source_file', 'is', null)
          .order('reading_at', { ascending: false })
          .limit(1)
        if (error) return Response.json({ error: error.message }, { status: 500 })
        const last = data?.[0]
        return Response.json({ last_reading_at: last?.reading_at ?? null, last_file: last?.source_file ?? null })
      },
      POST: async ({ request }) => {
        const token = process.env['WEATHER_INGEST_TOKEN']
        if (!token) {
          return new Response('Token de ingestão não configurado no servidor', { status: 500 })
        }

        const provided =
          request.headers.get('x-ingest-token') ??
          request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ??
          ''
        const a = Buffer.from(provided)
        const b = Buffer.from(token)
        if (a.length !== b.length || !timingSafeEqual(a, b)) {
          return new Response('Token inválido', { status: 401 })
        }

        const contentType = request.headers.get('content-type') ?? ''
        let content = ''
        let filename: string | null = request.headers.get('x-filename')
        if (contentType.includes('application/json')) {
          let body: unknown
          try {
            body = await request.json()
          } catch {
            return Response.json({ error: 'JSON inválido' }, { status: 400 })
          }
          const payload = body as { content?: unknown; filename?: unknown }
          content = typeof payload.content === 'string' ? payload.content : ''
          if (typeof payload.filename === 'string' && payload.filename) filename = payload.filename
        } else {
          content = await request.text()
        }

        if (!content.trim()) {
          return Response.json({ error: 'Conteúdo vazio' }, { status: 400 })
        }

        const latitude = Number(process.env['WEATHER_STATION_LAT'] ?? '-20.215')
        const longitude = Number(process.env['WEATHER_STATION_LON'] ?? '-40.297')

        const { readings, errors } = parseWeatherText(content, { latitude, longitude })
        if (readings.length === 0) {
          return Response.json({ received: 0, inserted: 0, duplicates: 0, invalid: errors.length, sampleErrors: errors.slice(0, 5) })
        }

        const { supabaseAdmin } = await import('@/integrations/supabase/client.server')

        let inserted = 0
        let duplicates = 0
        const CHUNK = 500
        for (let i = 0; i < readings.length; i += CHUNK) {
          const chunk = readings.slice(i, i + CHUNK).map((r) => ({ ...r, source_file: filename }))
          const { data, error } = await supabaseAdmin
            .from('weather_readings')
            .upsert(chunk, { onConflict: 'station,reading_at', ignoreDuplicates: true })
            .select('reading_at')
          if (error) {
            return Response.json({ error: `Falha ao gravar leituras: ${error.message}` }, { status: 500 })
          }
          inserted += data?.length ?? 0
          duplicates += chunk.length - (data?.length ?? 0)
        }

        return Response.json({
          received: readings.length + errors.filter((e) => e.startsWith('linha')).length,
          inserted,
          duplicates,
          invalid: errors.length,
          sampleErrors: errors.slice(0, 5),
        })
      },
    },
  },
})
