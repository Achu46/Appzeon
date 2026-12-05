"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { ArrowLeft, Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import api, { extractApiError } from "@/lib/api";
import { getDashboardRoute, setAuth } from "@/lib/auth";
import { prefetchWorkspaceData } from "@/lib/prefetch";
import AppLogo from "@/components/AppLogo";
import ThemeToggle from "@/components/ThemeToggle";
import AuthShowcasePanel from "@/components/AuthShowcasePanel";
import { Button, Input } from "@/components/ui";

const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Full name must be at least 2 characters"),
    email: z.string().trim().email("Enter a valid email address"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

function getPasswordStrength(pw) {
  if (!pw) return { score: 0, label: "", color: "bg-border" };
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 10) score++;
  if (/[A-Z]/.test(pw) && /[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;

  if (score <= 1) return { score: 1, label: "Weak", color: "bg-red-500" };
  if (score === 2) return { score: 2, label: "Fair", color: "bg-amber-500" };
  if (score === 3) return { score: 3, label: "Good", color: "bg-sky-500" };
  return { score: 4, label: "Strong", color: "bg-emerald-500" };
}

export default function RegisterPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
  });

  const passwordValue = watch("password");
  const strength = useMemo(() => getPasswordStrength(passwordValue), [passwordValue]);

  const onSubmit = async (values) => {
    try {
      const res = await api.post("/api/auth/register", {
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      });
      const { access_token, user } = res.data;
      setAuth(access_token, user);
      prefetchWorkspaceData(queryClient, user.role);
      toast.success("Developer account created!");
      router.replace(getDashboardRoute(user.role));
    } catch (err) {
      toast.error(extractApiError(err, "Registration failed"));
    }
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-background text-foreground flex flex-col-reverse lg:grid lg:grid-cols-2">
      {/* LEFT (Desktop, Fixed) / BOTTOM (Mobile): Showcase Panel */}
      <AuthShowcasePanel
        headline="Join your engineering team in seconds."
        subtext="Public registration creates a Developer workspace account. Admins can upgrade roles anytime."
        className="lg:h-full"
      />

      {/* RIGHT (Desktop, Scrollable) / TOP (Mobile): Registration Form */}
      <div className="flex flex-col justify-between p-4 sm:p-10 lg:p-12 lg:h-full lg:overflow-y-auto">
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

        <div className="mx-auto w-full max-w-md py-8">
          <div className="mb-7">
            <AppLogo className="mb-4" />
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Create your account
            </h1>
            <p className="mt-1.5 text-sm text-muted">
              Register as a Developer to track tasks, submit reviews, and collaborate.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <Input
              label="Full name"
              type="text"
              placeholder="Jane Developer"
              leftIcon={User}
              error={errors.name?.message}
              {...register("name")}
            />

            <Input
              label="Email address"
              type="email"
              placeholder="jane@company.com"
              leftIcon={Mail}
              error={errors.email?.message}
              {...register("email")}
            />

            <div>
              <Input
                label="Password"
                type={showPassword ? "text" : "password"}
                placeholder="At least 6 characters"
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
              {passwordValue ? (
                <div className="mt-2">
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((step) => (
                      <div
                        key={step}
                        className={`h-1.5 rounded-full transition-colors ${
                          strength.score >= step ? strength.color : "bg-surface-2"
                        }`}
                      />
                    ))}
                  </div>
                  <p className="mt-1 text-[11px] text-muted">
                    Strength: <strong className="text-foreground">{strength.label}</strong>
                  </p>
                </div>
              ) : null}
            </div>

            <Input
              label="Confirm password"
              type={showPassword ? "text" : "password"}
              placeholder="Re-enter your password"
              leftIcon={Lock}
              error={errors.confirmPassword?.message}
              {...register("confirmPassword")}
            />

            <Button
              type="submit"
              loading={isSubmitting}
              size="lg"
              className="w-full mt-2"
            >
              {isSubmitting ? "Creating account..." : "Create Account"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </div>

        <p className="text-xs text-muted text-center lg:text-left">
          Protected by JWT authentication & bcrypt encryption.
        </p>
      </div>
    </div>
  );
}
