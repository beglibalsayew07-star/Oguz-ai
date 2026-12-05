import {
  ArrowRight,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import './login.css';

const universityLogo = `${import.meta.env.BASE_URL}oguz-university-logo.png`;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthPage({ mode = 'login' }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { login, register, sessionError } = useAuth();

  const isRegister = mode === 'register';

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setError('');
    setNotice('');
    setSuccess('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setSuccess('');

    const email = form.email.trim().toLowerCase();
    const name = form.name.trim();

    if (!email || !form.password || (isRegister && (!name || !form.confirmPassword))) {
      setError('Ähli hökmany meýdanlary dolduryň.');
      return;
    }
    if (!emailPattern.test(email)) {
      setError('Dogry e-poçta salgysyny giriziň.');
      return;
    }
    if (isRegister && name.length > 100) {
      setError('Doly ady 100 nyşandan uzyn bolmaly däl.');
      return;
    }
    if (isRegister && (
      form.password.length < 8
      || new TextEncoder().encode(form.password).length > 72
    )) {
      setError('Parol azyndan 8 nyşan bolmaly we 72 baýtdan geçmeli däl.');
      return;
    }
    if (isRegister && form.password !== form.confirmPassword) {
      setError('Parollar gabat gelenok.');
      return;
    }

    setLoading(true);
    try {
      if (isRegister) {
        await register({ ...form, name, email });
        setSuccess('Hasabyňyz döredildi. Baş sahypa geçirilýärsiňiz...');
      } else {
        await login({
          email,
          password: form.password,
          rememberMe,
        });
        setSuccess('Ulgama üstünlikli girildi. Sahypa geçirilýärsiňiz...');
      }
    } catch (requestError) {
      setError(requestError.message || 'Näsazlyk ýüze çykdy. Täzeden synanyşyň.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-page">
      <div className="login-glow login-glow-one" aria-hidden="true" />
      <div className="login-glow login-glow-two" aria-hidden="true" />
      <div className="login-layout">
        <section className="login-brand-panel" aria-label="OGUZ AI uniwersitet nyşany">
          <div className="login-brand-lockup">
            <img className="university-logo" src={universityLogo} alt="Oguz Han uniwersitetiniň nyşany" />
            <div className="login-brand-name">
              <span>OGUZ AI</span>
              <span className="university-name">
                Oguz Han Inžener-tehnologiýalar uniwersiteti
              </span>
            </div>
          </div>

          <div className="login-intro">
            <span className="login-eyebrow">
              <Sparkles size={15} aria-hidden="true" />
              Uniwersitet üçin akylly çözgütler
            </span>
            <h1>OGUZ AI platformasyna hoş geldiňiz</h1>
            <p className="login-subtitle">Akylly uniwersitet kömekçisi</p>
            <p className="login-description">
              Okuw, meýilnama we akademiki ösüş üçin amatly gurallar bir platformada.
            </p>
          </div>

          <div className="login-benefits">
            <div className="login-benefit">
              <span className="benefit-icon"><GraduationCap size={19} /></span>
              <span>
                <strong>Uniwersitet durmuşy üçin</strong>
                <span>Okuw we akademiki işleriňizi bir ýerde dolandyryň.</span>
              </span>
            </div>
            <div className="login-benefit">
              <span className="benefit-icon"><ShieldCheck size={18} /></span>
              <span>
                <strong>Howpsuz giriş</strong>
                <span>Uniwersitet kömekçisi hasabyňyz bilen ulgama giriň.</span>
              </span>
            </div>
          </div>

          <div className="login-brand-footer">
            <span className="footer-line" />
            <span>Uniwersitetiň resmi tehnologiýa platformasy</span>
          </div>
        </section>

        <section className="login-card" aria-label={isRegister ? 'Hasap döretmek' : 'Ulgama girmek'}>
          <div className="card-brand-lockup">
            <img src={universityLogo} alt="" />
            <span>OGUZ AI</span>
          </div>

          <div className="login-card-heading">
            <span className="secure-label"><ShieldCheck size={15} /> Howpsuz uniwersitet girişi</span>
            <h2>{isRegister ? 'Talyplar üçin hasap döretmek' : 'Hasabyňyza giriň'}</h2>
            <p>
              {isRegister
                ? 'OGUZ AI platformasyny ulanmak üçin maglumatlaryňyzy giriziň.'
                : 'Dowam etmek üçin hasap maglumatlaryňyzy giriziň.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="login-form" noValidate>
            {isRegister && (
              <label className="login-field">
                <span className="login-field-label">Doly ady</span>
                <span className="login-input-wrap">
                  <User size={18} className="login-field-icon" aria-hidden="true" />
                  <input
                    type="text"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Adyňyzy we familiýaňyzy giriziň"
                    autoComplete="name"
                    maxLength={100}
                    required
                  />
                </span>
              </label>
            )}

            <label className="login-field">
              <span className="login-field-label">E-poçta salgysy</span>
              <span className="login-input-wrap">
                <Mail size={18} className="login-field-icon" aria-hidden="true" />
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="ady@uniwersitet.edu.tm"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck="false"
                  maxLength={150}
                  required
                />
              </span>
            </label>

            <label className="login-field">
              <span className="login-field-label">Parol</span>
              <span className="login-input-wrap">
                <Lock size={18} className="login-field-icon" aria-hidden="true" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Paroly giriziň"
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Paroly gizle' : 'Paroly görkez'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>

            {isRegister && (
              <label className="login-field">
                <span className="login-field-label">Paroly tassykla</span>
                <span className="login-input-wrap">
                  <Lock size={18} className="login-field-icon" aria-hidden="true" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    placeholder="Paroly gaýtadan giriziň"
                    autoComplete="new-password"
                    required
                  />
                </span>
              </label>
            )}

            {!isRegister && (
              <div className="login-options">
                <label className="remember-option">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(event) => setRememberMe(event.target.checked)}
                  />
                  <span>Meni ýatda sakla</span>
                </label>
                <button
                  type="button"
                  className="forgot-link"
                  onClick={() => {
                    setNotice('Paroly dikeltmek häzir elýeterli däl. Uniwersitetiň goldaw gullugyna ýüz tutuň.');
                    setError('');
                    setSuccess('');
                  }}
                >
                  Paroly unutdyňyzmy?
                </button>
              </div>
            )}

            {sessionError && <div className="login-message error-message" role="alert">{sessionError}</div>}
            {error && <div className="login-message error-message" role="alert">{error}</div>}
            {notice && <div className="login-message notice-message" role="status">{notice}</div>}
            {success && <div className="login-message success-message" role="status">{success}</div>}

            <button type="submit" className="login-submit" disabled={loading}>
              {loading ? (
                <>
                  <span className="login-spinner" aria-hidden="true" />
                  Ulgama girilýär...
                </>
              ) : (
                <>
                  {isRegister ? 'Hasap döret' : 'Ulgama gir'}
                  <ArrowRight size={18} aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <p className="login-switch">
            {isRegister ? 'Hasabyňyz barmy?' : 'OGUZ AI platformasynda täze?'}{' '}
            <Link to={isRegister ? '/login' : '/register'}>
              {isRegister ? 'Ulgama gir' : 'Hasap döret'}
            </Link>
          </p>
          <p className="login-card-caption">Uniwersitet ulanyjylary üçin ygtyýarly giriş</p>
        </section>
      </div>
    </main>
  );
}
