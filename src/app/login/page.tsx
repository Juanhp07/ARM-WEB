'use client';
import { useState, type FormEvent } from 'react';
import { Mail, Lock } from 'lucide-react';
import { supabase } from '../../lib/supabase/cliente';
import { cardStyle, inputClass, titleStyle } from '../../components/authUi';

export default function Login() {
  const [crear, setCrear] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(''); setAviso('');
    const f = new FormData(e.currentTarget);
    const cred = { email: String(f.get('email')), password: String(f.get('password')) };
    const s = supabase();
    const { data, error: err } = crear ? await s.auth.signUp(cred) : await s.auth.signInWithPassword(cred);
    if (err) return setError(err.message);
    if (crear && !data.session) return setAviso('Revisa tu correo para confirmar la cuenta.');
    window.location.href = '/';
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <form onSubmit={enviar} className="w-full max-w-md rounded-3xl p-8 space-y-4" style={cardStyle}>
        <h1 className="text-5xl font-bold text-center mb-6" style={titleStyle}>{crear ? 'Crear cuenta' : 'Entrar'}</h1>
        <div className="relative"><Mail className="absolute left-4 top-1/2 -translate-y-1/2 size-5 text-white/50" />
          <input name="email" type="email" required placeholder="Correo" className={inputClass} /></div>
        <div className="relative"><Lock className="absolute left-4 top-1/2 -translate-y-1/2 size-5 text-white/50" />
          <input name="password" type="password" required minLength={8} placeholder="Contraseña (mín. 8)" className={inputClass} /></div>
        {error && <p className="text-sm text-red-300">{error}</p>}
        {aviso && <p className="text-sm text-emerald-300">{aviso}</p>}
        <button className="w-full py-4 rounded-full bg-purple-500 hover:bg-purple-400 transition font-semibold">{crear ? 'Crear cuenta' : 'Entrar'}</button>
        <button type="button" onClick={() => setCrear(!crear)} className="w-full text-sm text-white/70 hover:text-white">
          {crear ? 'Ya tengo cuenta' : 'Crear una cuenta'}
        </button>
      </form>
    </main>
  );
}
