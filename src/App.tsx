import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import { AppProvider } from "@/context/AppContext";
import { Layout } from "@/components/Layout";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import Dashboard from "@/pages/Dashboard";
import Trabajos from "@/pages/Trabajos";
import Doctores from "@/pages/Doctores";
import Tipos from "@/pages/Tipos";
import Finanzas from "@/pages/Finanzas";
import Notificaciones from "@/pages/Notificaciones";

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/trabajos" element={<Trabajos />} />
              <Route path="/finanzas" element={<Finanzas />} />
              <Route path="/doctores" element={<Doctores />} />
              <Route path="/tipos" element={<Tipos />} />
              <Route path="/notificaciones" element={<Notificaciones />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster richColors position="top-center" closeButton />
    </AppProvider>
  );
}
