"use client";

import { useState } from "react";
import { ownerLogin, requestOwnerPasswordReset } from "./actions";

const inputClassName =
  "mt-2 block h-11 w-full rounded-md border border-slate-300 px-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#9b7c42] focus:ring-2 focus:ring-[#c9a45c]/25";

export default function OwnerLoginForm() {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={ownerLogin} className="mt-7 space-y-5">
      <label className="block text-sm font-medium text-slate-700">
        Email address
        <input
          autoComplete="username"
          className={inputClassName}
          name="email"
          placeholder="Enter your email address"
          required
          type="email"
        />
      </label>

      <label className="block text-sm font-medium text-slate-700">
        Password
        <span className="relative mt-2 block">
          <input
            autoComplete="current-password"
            className={`${inputClassName} pr-16`}
            minLength={12}
            name="password"
            required
            type={showPassword ? "text" : "password"}
          />
          <button
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 rounded-r-md px-3 text-xs font-semibold text-[#866b3a] hover:text-[#5c4827] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#c9a45c]"
            onClick={() => setShowPassword((visible) => !visible)}
            type="button"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </span>
      </label>

      <button
        className="h-11 w-full rounded-md bg-[#10233f] px-4 text-sm font-semibold text-white transition hover:bg-[#1b385d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a45c]"
        type="submit"
      >
        Sign in securely
      </button>

      <div className="text-center">
        <button
          className="text-sm font-medium text-[#866b3a] underline underline-offset-4 hover:text-[#5c4827] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a45c]"
          formAction={requestOwnerPasswordReset}
          formNoValidate
          type="submit"
        >
          Forgot your password?
        </button>
      </div>
    </form>
  );
}
