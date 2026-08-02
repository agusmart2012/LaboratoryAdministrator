import { FormEvent, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { FlaskConical, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/context/AppContext";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";

export default function Register() {
  const { user, register, loginWithGoogle, googleSignInAvailable, authReady } = useApp();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  if (authReady && user) return <Navigate to="/" replace />;

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("Las contraseñas no coinciden");
      return;
    }
    setLoading(true);
    const err = register(name, email, password);
    setLoading(false);
    if (err) {
      setError(err);
      return;
    }
    toast.success("Cuenta creada");
    navigate("/");
  }

  async function onGoogle() {
    setError("");
    setGoogleLoading(true);
    const result = await loginWithGoogle();
    if (result.redirecting) return;
    setGoogleLoading(false);
    if (result.error) {
      setError(result.error);
      toast.error(result.error);
      return;
    }
    toast.success("Cuenta lista con Google");
    navigate("/");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-teal-900 p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-500/20 text-teal-300">
            <FlaskConical size={32} />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white">LabAdmin</h1>
          <p className="mt-1 text-slate-400">Creá tu cuenta de laboratorio</p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 rounded-2xl bg-white p-8 shadow-2xl">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Registrarse</h2>
            <p className="mt-1 text-sm text-slate-500">
              Tu catálogo de doctores y trabajos es privado por cuenta
            </p>
          </div>

          {error && (
            <div className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}

          <GoogleSignInButton
            onClick={onGoogle}
            loading={googleLoading}
            label="Registrarse con Google"
          />

          <div className="relative py-1">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs uppercase tracking-wide">
              <span className="bg-white px-2 text-slate-400">o con email</span>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Nombre completo
            </label>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              placeholder="Ej: María López"
              autoComplete="name"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Email</label>
            <input
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="tu@email.com"
              autoComplete="email"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Contraseña</label>
            <input
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              placeholder="Mínimo 6 caracteres"
              autoComplete="new-password"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Confirmar contraseña
            </label>
            <input
              type="password"
              className="input"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              minLength={6}
              placeholder="Repetí la contraseña"
              autoComplete="new-password"
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
            {loading && <Loader2 size={16} className="animate-spin" />}
            Crear cuenta
          </button>

          {!googleSignInAvailable && (
            <p className="text-center text-xs text-slate-400">
              Para Google real: configurá Supabase o{" "}
              <code className="rounded bg-slate-100 px-1">VITE_GOOGLE_CLIENT_ID</code>
            </p>
          )}

          <p className="pt-1 text-center text-sm text-slate-500">
            ¿Ya tenés cuenta?{" "}
            <Link to="/login" className="font-medium text-brand-600 hover:underline">
              Iniciar sesión
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
