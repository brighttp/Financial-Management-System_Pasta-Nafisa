import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { glossary } from '../data/glossary';

export default function GlossaryModal({ onClose }) {
  const dialog = useRef(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Semua');
  useEffect(() => {
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    dialog.current.showModal();
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = overflow; previous?.focus(); };
  }, []);
  const categories = ['Semua', ...new Set(glossary.map(item => item.category))];
  const terms = glossary.filter(item => (category === 'Semua' || item.category === category) && `${item.term} ${item.description} ${item.formula || ''}`.toLocaleLowerCase('id').includes(query.trim().toLocaleLowerCase('id')));
  return createPortal(
    <dialog ref={dialog} onCancel={event => { event.preventDefault(); onClose(); }} aria-labelledby="glossary-title" className="glossary-dialog">
      <header className="glossary-header">
        <div><p className="glossary-eyebrow">PANDUAN PASTA NAFISA</p><h2 id="glossary-title">Istilah & Rumus</h2><p>Kenali angkanya. Pahami maknanya.</p></div>
        <button type="button" onClick={onClose} aria-label="Tutup glosarium" className="glossary-close"><span aria-hidden="true">×</span></button>
      </header>
      <div className="glossary-tools">
        <label htmlFor="glossary-search" className="sr-only">Cari istilah atau rumus</label>
        <input id="glossary-search" type="search" autoFocus placeholder="Cari margin, target harian, QRIS…" value={query} onChange={event => setQuery(event.target.value)} />
        <label htmlFor="glossary-category" className="sr-only">Kategori istilah</label>
        <select id="glossary-category" value={category} onChange={event => setCategory(event.target.value)}>{categories.map(value => <option key={value}>{value}</option>)}</select>
        <p role="status">{terms.length} istilah ditemukan <span>· Sesuai perhitungan aplikasi</span></p>
      </div>
      <div className="glossary-list">
        {terms.map(item => <details key={`${category}-${query}-${item.id}`} className="glossary-entry">
          <summary><span><small>{item.category}</small><strong>{item.term}</strong></span><span className="glossary-expand" aria-hidden="true">+</span></summary>
          <div className="glossary-definition"><p>{item.description}</p>
            {item.formula && <div className="glossary-formula"><h3>Rumus & aturan</h3><p>{item.formula}</p></div>}
            {item.example && <div className="glossary-example"><h3>Contoh sederhana</h3><p>{item.example}</p></div>}
          </div>
        </details>)}
        {!terms.length && <div className="glossary-empty"><h3>Istilah belum ditemukan</h3><p>Coba kata yang lebih singkat atau pilih kategori lain.</p><button type="button" onClick={() => { setQuery(''); setCategory('Semua'); }}>Tampilkan semua istilah</button></div>}
      </div>
    </dialog>, document.body
  );
}
