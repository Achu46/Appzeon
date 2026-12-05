"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { ArrowLeft, Eye, EyeOff, Lock, Mail } from "lucide-react";
import api, { extractApiError } from "@/lib/api";
import { getDashboardRoute, setAuth } from "@/lib/auth";
import { prefetchWorkspaceData } from "@/lib/prefetch";
import AppLogo from "@/components/AppLogo";
import ThemeToggle from "@/components/ThemeToggle";
import AuthShowcasePanel from "@/components/AuthShowcasePanel";
import { Button, Input } from "@/components/ui";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean().optional(),
});

export default function LoginPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", rememberMe: true },
  });

  const onSubmit = async (values) => {
    try {
      const res = await api.post("/api/auth/login", {
        email: values.email.trim(),
        password: values.password,
      });
      const { access_token, user } = res.data;
      setAuth(access_token, user);
      prefetchWorkspaceData(queryClient, user.role);
      toast.success(`Welcome back, ${user.name}!`);
      router.replace(getDashboardRoute(user.role));
    } catch (err) {
      toast.error(extractApiError(err, "Invalid email or password"));
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground grid grid-cols-1 lg:grid-cols-2">
      {/* LEFT: Login Form */}
      <div className="flex flex-col justify-between p-4 sm:p-10 lg:p-14">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-foreground hover:text-primary transition-colors"
          >
            <ArrowLeft className="h-4 w-4 stroke-[1.8]" />
            <span>Back to home</span>
          </Link>
          <ThemeToggle />
        </div>

        <div className="mx-auto w-full max-w-md py-10">
          <div className="mb-8">
            <AppLogo className="mb-4" />
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Welcome back
            </h1>
            <p className="mt-1.5 text-sm text-muted">
              Sign in to access your Appzeon workspace.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <Input
              label="Email address"
              type="email"
              placeholder="you@company.com"
              leftIcon={Mail}
              error={errors.email?.message}
              {...register("email")}
            />

            <Input
              label="Password"
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              leftIcon={Lock}
              error={errors.password?.message}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="rounded-lg p-1.5 text-muted hover:text-foreground focus-ring"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 stroke-[1.8]" />
                  ) : (
                    <Eye className="h-4 w-4 stroke-[1.8]" />
                  )}
                </button>
              }
              {...register("password")}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <label className="inline-flex items-center gap-2 text-muted cursor-pointer">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                  {...register("rememberMe")}
                />
                <span>Remember me</span>
              </label>
              <span className="text-xs text-muted">JWT protected session</span>
            </div>

            <Button
              type="submit"
              loading={isSubmitting}
              size="lg"
              className="w-full mt-2"
            >
              {isSubmitting ? "Signing in..." : "Sign In"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            New developer?{" "}
            <Link
              href="/register"
              className="font-semibold text-primary hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>

        <p className="text-xs text-muted text-center lg:text-left break-words">
          Demo: admin@appzeon.com / Admin123! · pm@appzeon.com / Manager123! · dev1@appzeon.com / Dev123!
        </p>
      </div>

      {/* RIGHT: Feature Showcase */}
      <AuthShowcasePanel />
    </div>
  );
}
