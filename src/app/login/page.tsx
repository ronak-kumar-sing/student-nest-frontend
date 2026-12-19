import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";
import { LoadingState } from "@/components/states/loading-state";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to Student Nest with an email verification code.",
};

export default function LoginPage() {
  return (
    <div className="flex min-h-[calc(100svh-4.5rem)] items-center bg-midnight bg-[url('/campus/mobile.webp')] bg-cover bg-bottom px-4 py-12 sm:py-16 md:bg-[url('/campus/hero.webp')] lg:min-h-[calc(100svh-5.5rem)]">
      <Suspense fallback={<LoadingState message="Loading sign-in..." />}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
