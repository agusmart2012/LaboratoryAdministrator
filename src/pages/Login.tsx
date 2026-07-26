import { FormEvent, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { FlaskConical, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/context/AppContext";

export default function Login() {
  const { user, login } = useApp();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const err = login(email, password);
    setLoading(false);
    if (err) {
      setError(err);
      return;
    }
    toast.success("Sesión iniciada");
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
          <p className="mt-1 text-slate-400">Administración de laboratorio dental</p>
        </div>

        <form onSubmit={onSubmit} className="space-y-5 rounded-2xl bg-white p-8 shadow-2xl">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Iniciar sesión</h2>
            <p className="mt-1 text-sm text-slate-500">Ingresá con tu email y contraseña</p>
          </div>

          {error && (
            <div className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Email</label>
            <input
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="tu@email.com"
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
              placeholder="••••••••"
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
            {loading && <Loader2 size={16} className="animate-spin" />}
            Entrar
          </button>

          <p className="pt-1 text-center text-sm text-slate-500">
            ¿No tenés cuenta?{" "}
            <Link to="/register" className="font-medium text-brand-600 hover:underline">
              Crear una cuenta
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
