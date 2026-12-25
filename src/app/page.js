'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';

export default function Home() {
  const [url, setUrl] = useState('');
  const [caricamento, setCaricamento] = useState(false);
  const [ricette, setRicette] = useState([]);
  const [selezionata, setSelezionata] = useState(null);
  const [errore, setErrore] = useState('');

  useEffect(() => {
    caricaRicette();
  }, []);

  async function caricaRicette() {
    const { data, error } = await supabase
      .from('ricette')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) {
      setRicette(data);
      if (data.length > 0 && !selezionata) {
        setSelezionata(data[0]);
      }
    }
  }

  async function aggiungiRicetta(e) {
    e.preventDefault();
    if (!url.trim()) return;
    setCaricamento(true);
    setErrore('');

    try {
      const res = await fetch('/api/estrai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Errore sconosciuto');

      setRicette([data, ...ricette]);
      setSelezionata(data);
      setUrl('');
    } catch (err) {
      setErrore(err.message);
    } finally {
      setCaricamento(false);
    }
  }

  async function toggleIngrediente(index) {
    if (!selezionata) return;
    const nuoviIngredienti = selezionata.ingredienti.map((ing, i) =>
      i === index ? { ...ing, comprato: !ing.comprato } : ing
    );

    const ricettaAggiornata = { ...selezionata, ingredienti: nuoviIngredienti };
    setSelezionata(ricettaAggiornata);
    setRicette(ricette.map(r => (r.id === selezionata.id ? ricettaAggiornata : r)));

    await supabase
      .from('ricette')
      .update({ ingredienti: nuoviIngredienti })
      .eq('id', selezionata.id);
  }

  async function eliminaRicetta(id) {
    await supabase.from('ricette').delete().eq('id', id);
    const rimanenti = ricette.filter(r => r.id !== id);
    setRicette(rimanenti);
    if (selezionata?.id === id) {
      setSelezionata(rimanenti[0] || null);
    }
  }

  return (
    <main style={{ maxWidth: '900px', margin: '0 auto', padding: '24px 16px' }}>
      <h1 style={{ fontSize: '28px', marginBottom: '20px', color: '#1e293b' }}>🍳 Ricettario Smart</h1>

      <form onSubmit={aggiungiRicetta} style={{ display: 'flex', gap: '10px', marginBottom: '24px', flexWrap: 'wrap' }}>
        <input
          type="url"
          placeholder="Incolla qui l'URL della ricetta..."
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          required
          style={{ flex: 1, minWidth: '240px', padding: '12px 16px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '16px' }}
        />
        <button
          type="submit"
          disabled={caricamento}
          style={{ padding: '12px 24px', borderRadius: '8px', border: 'none', backgroundColor: '#2563eb', color: 'white', fontWeight: 'bold', fontSize: '16px', cursor: caricamento ? 'wait' : 'pointer' }}
        >
          {caricamento ? 'Analisi in corso...' : 'Inserisci'}
        </button>
      </form>

      {errore && <p style={{ color: '#dc2626', backgroundColor: '#fee2e2', padding: '12px', borderRadius: '8px' }}>{errore}</p>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px', alignItems: 'start' }}>
        <div style={{ backgroundColor: 'white', padding: '16px', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <h2 style={{ fontSize: '18px', marginTop: 0, borderBottom: '1px solid #e2e8f0', paddingBottom: '10px' }}>
            Le tue ricette ({ricette.length})
          </h2>
          {ricette.length === 0 ? (
            <p style={{ color: '#64748b', fontSize: '14px' }}>Nessuna ricetta salvata. Incolla un link qui sopra per iniziare!</p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {ricette.map((r) => (
                <li
                  key={r.id}
                  onClick={() => setSelezionata(r)}
                  style={{
                    padding: '10px 12px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    backgroundColor: selezionata?.id === r.id ? '#eff6ff' : '#f8fafc',
                    border: selezionata?.id === r.id ? '1px solid #3b82f6' : '1px solid transparent',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <span style={{ fontWeight: selezionata?.id === r.id ? '600' : '400' }}>{r.titolo}</span>
                  <button
                    onClick={(e) => { e.stopPropagation(); eliminaRicetta(r.id); }}
                    title="Elimina ricetta"
                    style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '16px' }}
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {selezionata && (
          <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <h2 style={{ marginTop: 0, fontSize: '22px', color: '#0f172a' }}>{selezionata.titolo}</h2>
            {selezionata.url_originale && (
              <a href={selezionata.url_originale} target="_blank" rel="noreferrer" style={{ fontSize: '13px', color: '#2563eb', display: 'inline-block', marginBottom: '20px' }}>
                Vedi pagina originale ↗
              </a>
            )}

            <h3 style={{ fontSize: '18px', borderBottom: '1px solid #e2e8f0', paddingBottom: '8px' }}>🛒 Lista Spesa / Ingredienti</h3>
            <ul style={{ listStyle: 'none', padding: 0, marginBottom: '24px' }}>
              {selezionata.ingredienti.map((ing, idx) => (
                <li
                  key={idx}
                  onClick={() => toggleIngrediente(idx)}
                  style={{
                    padding: '8px 4px',
                    borderBottom: '1px solid #f1f5f9',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    textDecoration: ing.comprato ? 'line-through' : 'none',
                    color: ing.comprato ? '#94a3b8' : '#1e293b'
                  }}
                >
                  <input type="checkbox" checked={ing.comprato} onChange={() => {}} style={{ width: '18px', height: '18px', cursor: 'pointer' }} />
                  <span>{ing.nome}</span>
                </li>
              ))}
            </ul>

            <h3 style={{ fontSize: '18px', borderBottom: '1px solid #e2e8f0', paddingBottom: '8px' }}>👨‍🍳 Procedimento (con dosi)</h3>
            <ol style={{ paddingLeft: '20px', lineHeight: '1.6', color: '#334155' }}>
              {selezionata.procedimento.map((step, idx) => (
                <li key={idx} style={{ marginBottom: '12px' }}>{step}</li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </main>
  );
}
