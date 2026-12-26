"use client";

import Image from "next/image";
import Link from "next/link";
import { login, register } from "@/app/actions";
import { useServerForm } from "@/components/useServerForm";
import { BLOOD_GROUPS, MARITAL_STATUSES } from "@/lib/options";
import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Eye, EyeOff, Home, IdCard, Landmark, Lock, Mail, MapPin, Phone, User } from "lucide-react";

const REGISTER_FIELDS = [
  { name: "name", label: "Name & Surname", icon: User, autoComplete: "name" },
  { name: "email", label: "Email ID", icon: Mail, type: "email", autoComplete: "email" },
  { name: "gothram", label: "Gothram", icon: IdCard },
  { name: "mandal", label: "Mandal", icon: MapPin },
  { name: "district", label: "District", icon: MapPin },
  { name: "village", label: "Village", icon: MapPin },
  { name: "houseNo", label: "House No.", icon: Home },
  { name: "landmark", label: "Nearby Landmark (optional)", icon: Landmark, optional: true },
];

type InputProps = InputHTMLAttributes<HTMLInputElement> & { label: string; icon: typeof User; prefix?: string; end?: ReactNode };

function Input({ label, icon: Icon, prefix, end, ...props }: InputProps) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-300 bg-white/70 px-4 focus-within:border-brand-green focus-within:ring-2 focus-within:ring-emerald-100">
      <Icon size={18} className="shrink-0 text-slate-500" />
      {prefix && <span className="text-sm font-semibold text-slate-700">{prefix}</span>}
      <input aria-label={label} placeholder={label} required {...props} className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none" />
      {end}
    </div>
  );
}

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const isLogin = mode === "login";
  const { state, pending, onSubmit } = useServerForm(isLogin ? login : register);
  const [notice, setNotice] = useState("");
  const message = notice || state.message;
  const [show, setShow] = useState(false);

  const eye = (
    <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} className="text-slate-500">
      {show ? <Eye size={18} /> : <EyeOff size={18} />}
    </button>
  );
  const button = "flex w-full items-center justify-center rounded-full border-2 border-[#cbb161] bg-[linear-gradient(180deg,#557049,#38502f)] py-3 text-lg font-semibold text-white shadow-md hover:brightness-110";

  return (
    <div className="relative isolate flex min-h-screen flex-1 items-center justify-center overflow-hidden bg-[linear-gradient(180deg,#f9f3ea_0%,#f7f1e4_55%,#e4e6d5_100%)] px-4 py-8">
      {/* decorations cut from the design: two sides and the mandala on top */}
      <Image src="/images/auth-left.jpg" alt="" width={360} height={1086} priority className="pointer-events-none fixed left-0 top-0 -z-10 h-screen w-auto max-w-none opacity-40 [mask-image:linear-gradient(90deg,#000_65%,transparent)] md:opacity-100" />
      <Image src="/images/auth-right.jpg" alt="" width={358} height={1086} priority className="pointer-events-none fixed right-0 top-0 -z-10 h-screen w-auto max-w-none opacity-40 [mask-image:linear-gradient(270deg,#000_65%,transparent)] md:opacity-100" />
      <Image src="/images/auth-top.jpg" alt="" width={660} height={118} priority className="pointer-events-none absolute left-1/2 top-0 -z-10 w-[660px] max-w-none -translate-x-1/2 [mask-image:linear-gradient(90deg,transparent,#000_15%,#000_85%,transparent)]" />

      <div className="w-full max-w-[520px] rounded-[32px] border border-[#eadfba] bg-[#fffdf9] px-6 py-6 shadow-[0_18px_45px_rgba(90,80,40,.18)] sm:px-14">
        <Link href="/" aria-label="AVAM Foundation home">
          <Image src="/images/logo.png" alt="" width={120} height={120} priority className="mx-auto" />
        </Link>
        <h1 className="text-center font-display text-[28px] font-bold text-[#3d5c2f] sm:text-3xl">AVAM FOUNDATION</h1>
        <div className="my-1 flex items-center gap-2"><span className="h-px flex-1 bg-[#cbb161]" /><Lotus className="w-9" /><span className="h-px flex-1 bg-[#cbb161]" /></div>
        <p className="text-center font-display text-base italic text-[#3d5c2f]">Together for a Better Tomorrow</p>
        {!isLogin && <p className="mt-3 text-center text-sm font-semibold text-slate-700">Create your membership</p>}

          <>
              <form method="post" onSubmit={(event) => { setNotice(""); onSubmit(event); }} className="mt-5 space-y-3">
                {!isLogin && REGISTER_FIELDS.map(({ optional, ...field }) => <Input key={field.name} {...field} required={!optional} />)}
                <Input name="mobile" label="Mobile Number" icon={Phone} prefix="+91" type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" title="Enter a 10 digit mobile number" autoComplete="tel-national" />
                <Input name="password" label="Password" icon={Lock} type={show ? "text" : "password"} minLength={8} autoComplete={isLogin ? "current-password" : "new-password"} end={eye} />
                {!isLogin && <Input name="confirm" label="Confirm Password" icon={Lock} type={show ? "text" : "password"} minLength={8} autoComplete="new-password" />}

                {!isLogin && (
                  <>
                    <Select name="bloodGroup" label="Blood Group" options={BLOOD_GROUPS} />
                    <Select name="maritalStatus" label="Marital Status" options={MARITAL_STATUSES} />
                    <label className="block text-sm text-slate-600">
                      Profile Photo (optional, up to 2 MB)
                      <input type="file" name="photo" accept="image/jpeg,image/png,image/webp" className="mt-1 block w-full text-xs file:mr-3 file:rounded-full file:border-0 file:bg-brand-green-pale file:px-4 file:py-2 file:font-semibold file:text-brand-green" />
                    </label>
                    <p className="text-xs text-slate-500">Your membership ID is given automatically when you sign up. Your details are seen only by you and AVAM administrators.</p>
                  </>
                )}

                {isLogin && (
                  <div className="flex items-center justify-between text-sm">
                    <label className="flex items-center gap-2 text-slate-700"><input type="checkbox" name="remember" className="h-4 w-4 accent-[#0b4a22]" /> Remember Me</label>
                    <button type="button" onClick={() => setNotice("Password reset is not available yet.")} className="font-semibold text-[#0b4a22]">Forgot Password?</button>
                  </div>
                )}

                <button type="submit" disabled={pending} className={`${button} disabled:opacity-60`}>{pending ? "Please wait…" : isLogin ? "Login" : "Sign Up"}</button>
              </form>

              <div className="my-3 flex items-center gap-3 text-xs font-semibold text-slate-600"><span className="h-px flex-1 bg-[#cbb161]" />OR<span className="h-px flex-1 bg-[#cbb161]" /></div>
              <button type="button" onClick={() => setNotice("Google sign in is not available yet.")} className="flex w-full items-center justify-center gap-3 rounded-full border border-[#cbb161] bg-white py-3 text-sm font-bold text-slate-800">
                <GoogleIcon /> Continue with Google
              </button>
          </>

          {message && <p role="status" className="mt-3 rounded-xl bg-amber-100 px-4 py-2.5 text-center text-sm text-amber-900">{message}</p>}

            <p className="mt-4 text-center text-sm text-slate-600">
              {isLogin ? "Don’t have an account? " : "Already have an account? "}
              <Link href={isLogin ? "/register" : "/login"} className="font-bold text-[#0b4a22] underline">{isLogin ? "Sign Up" : "Login"}</Link>
            </p>
          <Lotus className="mx-auto mt-3 w-16" />
      </div>
    </div>
  );
}

function Select({ name, label, options }: { name: string; label: string; options: string[] }) {
  return (
    <select name={name} aria-label={label} required defaultValue="" className="w-full rounded-xl border border-slate-300 bg-white/70 px-4 py-3 text-sm text-slate-700 outline-none focus:border-brand-green">
      <option value="" disabled>{label}</option>
      {options.map((option) => <option key={option}>{option}</option>)}
    </select>
  );
}

function Lotus({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 64 36" fill="none" stroke="#c4a24c" strokeWidth="1.5" aria-hidden="true" className={className}>
      <path d="M32 3c7 8 7 20 0 29-7-9-7-21 0-29Z" />
      <path d="M32 32c-10 0-18-6-19-19 10 1 17 8 19 19Zm0 0c10 0 18-6 19-19-10 1-17 8-19 19Z" />
      <path d="M32 33C20 36 8 32 3 23c9-2 20 1 29 10Zm0 0c12 3 24-1 29-10-9-2-20 1-29 10Z" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.2C12.4 13.7 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M47 24.5c0-1.6-.2-3.1-.4-4.5H24v9h12.9c-.6 3-2.3 5.5-4.8 7.2l7.7 6C44.4 38 47 31.8 47 24.5z" />
      <path fill="#FBBC05" d="M10.5 28.6c-.5-1.5-.8-3-.8-4.6s.3-3.1.8-4.6l-7.9-6.2C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.9-6.2z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.4-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.2C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}
