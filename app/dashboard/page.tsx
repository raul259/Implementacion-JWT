"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface User {
  email: string;
  name: string;
  role: string;
}

const HTML_TAGS = [
  { tag: "<!DOCTYPE>", desc: "Declara el tipo de documento" },
  { tag: "<html>", desc: "Elemento raíz de la página" },
  { tag: "<head>", desc: "Metadatos del documento" },
  { tag: "<body>", desc: "Contenido visible de la página" },
  { tag: "<h1>–<h6>", desc: "Encabezados de nivel 1 a 6" },
  { tag: "<p>", desc: "Párrafo de texto" },
  { tag: "<a>", desc: "Enlace/hipervínculo" },
  { tag: "<img>", desc: "Imagen embebida" },
  { tag: "<div>", desc: "Contenedor de bloque genérico" },
  { tag: "<span>", desc: "Contenedor en línea genérico" },
  { tag: "<ul> / <ol>", desc: "Listas desordenadas / ordenadas" },
  { tag: "<li>", desc: "Elemento de lista" },
  { tag: "<form>", desc: "Formulario interactivo" },
  { tag: "<input>", desc: "Campo de entrada de datos" },
  { tag: "<button>", desc: "Botón interactivo" },
];

const COURSE_FUNCTIONS = [
  { name: "useState()", desc: "Gestiona el estado local de un componente React" },
  { name: "useEffect()", desc: "Ejecuta efectos secundarios en componentes" },
  { name: "useRouter()", desc: "Accede al router de Next.js para navegación" },
  { name: "fetch()", desc: "Realiza peticiones HTTP asíncronas a APIs" },
  { name: "jwt.sign()", desc: "Genera un token JWT firmado con una clave secreta" },
  { name: "jwt.verify()", desc: "Verifica y decodifica un token JWT" },
  { name: "NextResponse.json()", desc: "Devuelve respuestas JSON desde Route Handlers" },
  { name: "localStorage.setItem()", desc: "Guarda datos en el almacenamiento local del navegador" },
  { name: "zodResolver()", desc: "Integra esquemas Zod con react-hook-form" },
  { name: "middleware()", desc: "Intercepta y protege rutas en Next.js" },
];

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("user");

    if (!token || !userData) {
      router.replace("/login");
      return;
    }

    try {
      const parsed: User = JSON.parse(userData);
      setUser(parsed);
    } catch {
      router.replace("/login");
    } finally {
      setLoading(false);
    }
  }, [router]);

  const handleLogout = async () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    await fetch("/api/logout", { method: "POST" });
    router.replace("/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: "#171219" }}>
        <div className="flex flex-col items-center gap-3">
          <svg className="animate-spin h-8 w-8" style={{ color: "#F0386B" }} viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
          </svg>
          <p className="text-white/60 text-sm">Verificando sesión...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#171219" }}>
      <nav
        className="sticky top-0 z-50 border-b flex items-center justify-between px-6 py-4"
        style={{ backgroundColor: "#1a1220", borderColor: "rgba(255,255,255,0.08)" }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ backgroundColor: "#F0386B" }}
          >
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <span className="text-white font-semibold text-lg">Panel Privado</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm hidden sm:block" style={{ color: "#aaa" }}>
            {user.email}
          </span>
          <Button
            onClick={handleLogout}
            size="sm"
            className="font-medium text-white hover:opacity-90"
            style={{ backgroundColor: "#F0386B" }}
          >
            Cerrar sesión
          </Button>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        <div
          className="rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
          style={{ background: "linear-gradient(135deg, #225560 0%, #1a3a44 100%)", border: "1px solid rgba(34,85,96,0.6)" }}
        >
          <div>
            <p className="text-sm font-medium mb-1" style={{ color: "#FAF33E" }}>
              Bienvenido de vuelta
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">
              {user.name}
            </h1>
            <p className="text-white/60 text-sm mt-1">{user.email}</p>
          </div>
          <div
            className="px-4 py-2 rounded-full text-sm font-semibold"
            style={{ backgroundColor: "rgba(240,56,107,0.2)", color: "#FF5376", border: "1px solid rgba(240,56,107,0.3)" }}
          >
            {user.role}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: "Estado", value: "Activo", color: "#FAF33E" },
            { label: "Sesión", value: "JWT — 5m", color: "#FF5376" },
            { label: "Acceso", value: "Completo", color: "#F0386B" },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl p-4"
              style={{ backgroundColor: "#1e1520", border: "1px solid rgba(255,255,255,0.06)" }}
            >
              <p className="text-xs uppercase tracking-wider mb-2" style={{ color: "#666" }}>
                {item.label}
              </p>
              <p className="text-lg font-bold" style={{ color: item.color }}>
                {item.value}
              </p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="border-0" style={{ backgroundColor: "#1e1520", border: "1px solid rgba(255,255,255,0.06)" }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-white flex items-center gap-2 text-lg">
                <span
                  className="w-6 h-6 rounded flex items-center justify-center text-xs font-bold"
                  style={{ backgroundColor: "#225560", color: "#FAF33E" }}
                >
                  H
                </span>
                Top 15 Etiquetas HTML
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {HTML_TAGS.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 rounded-lg px-3 py-2 transition-colors hover:bg-white/5"
                  >
                    <span
                      className="font-mono text-xs px-2 py-0.5 rounded min-w-[90px] text-center"
                      style={{ backgroundColor: "rgba(250,243,62,0.1)", color: "#FAF33E", border: "1px solid rgba(250,243,62,0.2)" }}
                    >
                      {item.tag}
                    </span>
                    <span className="text-sm" style={{ color: "#bbb" }}>
                      {item.desc}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-0" style={{ backgroundColor: "#1e1520", border: "1px solid rgba(255,255,255,0.06)" }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-white flex items-center gap-2 text-lg">
                <span
                  className="w-6 h-6 rounded flex items-center justify-center text-xs font-bold"
                  style={{ backgroundColor: "#F0386B", color: "#fff" }}
                >
                  f
                </span>
                Funciones del Curso
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {COURSE_FUNCTIONS.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-3 rounded-lg px-3 py-2 transition-colors hover:bg-white/5"
                  >
                    <span
                      className="font-mono text-xs px-2 py-0.5 rounded mt-0.5 whitespace-nowrap"
                      style={{ backgroundColor: "rgba(240,56,107,0.1)", color: "#FF5376", border: "1px solid rgba(240,56,107,0.2)" }}
                    >
                      {item.name}
                    </span>
                    <span className="text-sm leading-relaxed" style={{ color: "#bbb" }}>
                      {item.desc}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div
          className="rounded-xl p-4 text-xs text-center"
          style={{ backgroundColor: "rgba(34,85,96,0.15)", border: "1px solid rgba(34,85,96,0.3)", color: "#666" }}
        >
          HTTP es un protocolo sin estado — JWT permite mantener la identidad del usuario entre peticiones.
          El token expira en 5 minutos. Al cerrar sesión, se elimina del cliente (no del servidor).
        </div>
      </main>
    </div>
  );
}
