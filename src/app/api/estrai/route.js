import { NextResponse } from 'next/server';
import * as cheerio from 'cheerio';
import { GoogleGenAI, Type } from '@google/genai';
import { supabase } from '@/lib/supabase';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function POST(request) {
  try {
    const { url } = await request.json();
    if (!url) {
      return NextResponse.json({ error: 'Inserisci un URL valido' }, { status: 400 });
    }

    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    const html = await res.text();
    const $ = cheerio.load(html);
    $('script, style, nav, footer, header, aside, iframe').remove();
    const testoPulito = $('body').text().replace(/\s+/g, ' ').trim().slice(0, 25000);

    const prompt = `Analizza il testo di questa pagina web ed estrai la ricetta.
Regole fondamentali:
1. Estrai il titolo della ricetta.
2. Estrai tutti gli ingredienti con la rispettiva dose precisa.
3. Riscrivi il procedimento passo dopo passo. OGNI VOLTA che nel procedimento viene menzionato un ingrediente, DEVI inserire esplicitamente la sua dose esatta accanto al nome (esempio: invece di scrivere "unire il latte alla farina", scrivi "unire 250 ml di latte a 300 g di farina").

Testo pagina:
${testoPulito}`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            titolo: { type: Type.STRING },
            ingredienti: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  nome: { type: Type.STRING, description: "Ingrediente e dose, es: 300 g di farina 00" },
                  comprato: { type: Type.BOOLEAN, description: "Sempre false all'inizio" }
                },
                required: ['nome', 'comprato']
              }
            },
            procedimento: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ['titolo', 'ingredienti', 'procedimento']
        }
      }
    });

    const datiRicetta = JSON.parse(response.text);

    const { data, error } = await supabase
      .from('ricette')
      .insert([
        {
          titolo: datiRicetta.titolo,
          url_originale: url,
          ingredienti: datiRicetta.ingredienti,
          procedimento: datiRicetta.procedimento
        }
      ])
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json(data);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Errore durante l\'estrazione della ricetta' }, { status: 500 });
  }
}
