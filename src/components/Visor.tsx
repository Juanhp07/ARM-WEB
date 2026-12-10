'use client';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

/** Abre una foto en grande desde cualquier parte, igual que los avisos usan 'show-toast'. */
export const verFoto = (src: string, alt: string) => window.dispatchEvent(new CustomEvent('ver-foto', { detail: { src, alt } }));

export function Visor() {
  const [foto, setFoto] = useState<{ src: string; alt: string } | null>(null);
  useEffect(() => {
    const abrir = (e: Event) => setFoto((e as CustomEvent).detail);
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') setFoto(null); };
    window.addEventListener('ver-foto', abrir);
    window.addEventListener('keydown', tecla);
    return () => { window.removeEventListener('ver-foto', abrir); window.removeEventListener('keydown', tecla); };
  }, []);

  return (
    <AnimatePresence>
      {foto && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setFoto(null)}
          role="dialog" aria-modal="true" aria-label={foto.alt} className="fixed inset-0 z-[300] flex items-center justify-center bg-black/80 p-4 backdrop-blur-xl">
          <motion.img src={foto.src} alt={foto.alt} onClick={(e) => e.stopPropagation()} initial={{ scale: 0.92 }} animate={{ scale: 1 }} exit={{ scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }} className="max-h-[85dvh] max-w-full rounded-2xl object-contain" />
          <button autoFocus onClick={() => setFoto(null)} aria-label="Cerrar" className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"><X className="h-5 w-5" /></button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Miniatura que se amplía al tocarla. */
export const Miniatura = ({ src, alt, className = '' }: { src: string; alt: string; className?: string }) => (
  <button type="button" onClick={() => verFoto(src, alt)} aria-label={`Ampliar: ${alt}`} className="block cursor-zoom-in rounded-2xl">
    <img src={src} alt={alt} className={`rounded-2xl ${className}`} />
  </button>
);
