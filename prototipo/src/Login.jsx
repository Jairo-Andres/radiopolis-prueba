import { useState } from 'react'
import { iniciales } from './data.js'
import { Icono } from './ui.jsx'

// Ingreso simulado con la cuenta corporativa de Google.
// En producción: Supabase Auth con Google OAuth, restringido al dominio de la empresa;
// la plataforma no guarda contraseñas y el administrador solo asigna área y rol.
const DOMINIO = 'radiopolis.example'

function LogoG() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z" />
      <path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.8l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
    </svg>
  )
}

export default function Login({ usuarios, entrar }) {
  const [paso, setPaso] = useState('inicio') // inicio | cuentas
  const [otro, setOtro] = useState('')
  const [error, setError] = useState('')

  const probarOtro = () => {
    const correo = otro.trim().toLowerCase()
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) return setError('Escribe un correo válido.')
    if (!correo.endsWith(`@${DOMINIO}`)) return setError(`Solo se permiten cuentas corporativas @${DOMINIO}. Las cuentas personales de Google no entran.`)
    const u = usuarios.find(x => x.email.toLowerCase() === correo)
    if (!u) return setError('Tu cuenta es corporativa pero no tiene acceso todavía. Pide al administrador que te agregue y te asigne un área.')
    if (!u.activo) return setError('Tu usuario está desactivado. Habla con el administrador.')
    entrar(u.id)
  }

  return (
    <div className="login">
      <div className="login-marca">
        <div className="logo"><span>R</span><div><b>Radiopolis</b><small>Gestión de eventos</small></div></div>
        <h1>De la OP al evento listo</h1>
        <ul>
          <li><Icono n="doc" s={16} />Todas las OP, cotizaciones y órdenes del evento en un solo lugar</li>
          <li><Icono n="check" s={16} />Registro de quién recibió cada versión y cuándo</li>
          <li><Icono n="cambio" s={16} />Avisos cuando una OP llega tarde o cambia</li>
          <li><Icono n="panel" s={16} />Qué área está lista para cada evento</li>
        </ul>
        <span className="sub">Prototipo con datos ficticios · prueba técnica</span>
      </div>

      <div className="login-caja">
        {paso === 'inicio' ? <>
          <h2>Inicia sesión</h2>
          <p className="sub">Con tu cuenta corporativa de Google. No hay contraseñas nuevas que recordar.</p>
          <button className="btn-google" onClick={() => setPaso('cuentas')}><LogoG />Continuar con Google</button>
          <p className="login-nota"><Icono n="candado" s={12} /> Solo cuentas @{DOMINIO}. Tu área y tus permisos los asigna el administrador.</p>
        </> : <>
          <button className="volver" onClick={() => { setPaso('inicio'); setError('') }}><Icono n="atras" s={14} />Atrás</button>
          <h2>Elige una cuenta</h2>
          <p className="sub">Demo: estas son las cuentas ficticias de la prueba. En producción aquí aparece la ventana de Google.</p>
          <ul className="cuentas">{usuarios.map(u => (
            <li key={u.id}><button disabled={!u.activo} onClick={() => entrar(u.id)}>
              <span className="avatar">{iniciales(u.area || 'AD')}</span>
              <span className="cuenta-txt"><b>{u.nombre}</b><span className="sub">{u.email}</span></span>
              <span className="tag">{u.activo ? (u.area || 'Admin') : 'Desactivado'}</span></button></li>))}</ul>
          <div className="otro-correo">
            <label>Usar otra cuenta<input type="email" value={otro} onChange={e => { setOtro(e.target.value); setError('') }} onKeyDown={e => e.key === 'Enter' && probarOtro()} placeholder={`nombre@${DOMINIO}`} /></label>
            <button className="btn" onClick={probarOtro}>Siguiente</button>
          </div>
          {error && <p className="error-campo bloque"><Icono n="alerta" s={13} />{error}</p>}
        </>}
      </div>
    </div>
  )
}
