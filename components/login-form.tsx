"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

const loginSchema = z.object({
  email: z.string().trim().email("Introduce un email válido"),
  password: z.string().trim().min(1, "La contraseña es requerida"),
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function LoginForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormData) => {
    setLoading(true);
    setServerError(null);

    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const json = await res.json();

      if (!res.ok) {
        setServerError(json.error || "Error al iniciar sesión");
        return;
      }

      localStorage.setItem("token", json.token);
      localStorage.setItem("user", JSON.stringify(json.user));
      router.push("/dashboard");
    } catch {
      setServerError("Error de conexión. Inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ backgroundColor: "#171219" }}>
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div
            className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4"
            style={{ backgroundColor: "#F0386B" }}
          >
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-white">Bienvenido</h1>
          <p className="text-sm mt-1" style={{ color: "#FF5376" }}>
            Inicia sesión para continuar
          </p>
        </div>

        <Card className="border-0 shadow-2xl" style={{ backgroundColor: "#1e1520", borderColor: "rgba(255,255,255,0.08)" }}>
          <CardHeader className="pb-4">
            <CardTitle className="text-white text-xl">Iniciar sesión</CardTitle>
            <CardDescription style={{ color: "#888" }}>
              Introduce tus credenciales de acceso
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-white text-sm font-medium">
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="admin@tomates.com"
                  {...register("email")}
                  className="border-white/10 text-white placeholder:text-white/30 focus-visible:ring-1 h-11"
                  style={{ backgroundColor: "rgba(255,255,255,0.06)" }}
                />
                {errors.email && (
                  <p className="text-sm" style={{ color: "#FF5376" }}>
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-white text-sm font-medium">
                  Contraseña
                </Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  {...register("password")}
                  className="border-white/10 text-white placeholder:text-white/30 focus-visible:ring-1 h-11"
                  style={{ backgroundColor: "rgba(255,255,255,0.06)" }}
                />
                {errors.password && (
                  <p className="text-sm" style={{ color: "#FF5376" }}>
                    {errors.password.message}
                  </p>
                )}
              </div>

              {serverError && (
                <div
                  className="rounded-lg p-3 text-sm text-white"
                  style={{ backgroundColor: "rgba(240,56,107,0.15)", borderLeft: "3px solid #F0386B" }}
                >
                  {serverError}
                </div>
              )}

              <Button
                type="submit"
                disabled={loading}
                className="w-full h-11 font-semibold text-white transition-all duration-200 hover:opacity-90 active:scale-[0.98]"
                style={{ backgroundColor: "#F0386B" }}
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    Iniciando sesión...
                  </span>
                ) : (
                  "Iniciar sesión"
                )}
              </Button>
            </form>

            <div className="mt-6 p-3 rounded-lg" style={{ backgroundColor: "rgba(34,85,96,0.3)", border: "1px solid rgba(34,85,96,0.5)" }}>
              <p className="text-xs text-center" style={{ color: "#aaa" }}>
                Usuario de prueba:{" "}
                <span className="font-mono" style={{ color: "#FAF33E" }}>admin@tomates.com</span>{" "}
                /{" "}
                <span className="font-mono" style={{ color: "#FAF33E" }}>1234</span>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
