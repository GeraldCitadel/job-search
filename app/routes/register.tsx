import { useState } from "react";
import { Form, Link, redirect, useActionData, useNavigation } from "react-router";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { Eye, EyeOff, Mail, UserRound } from "lucide-react";
import { prisma } from "~/lib/db.server";
import { registerUser } from "~/lib/auth/auth.server";
import { createUserSession, getUserId } from "~/lib/auth/session.server";

const EMAIL_REGEX = /^(?!.*\.\.)(?!\.)(?!.*\.@)[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/;

export async function loader({ request }: LoaderFunctionArgs) {
    const userId = await getUserId(request);
    if (userId) return redirect("/jobs");
    return null;
}

export async function action({ request }: ActionFunctionArgs) {
    const formData = await request.formData();

    // Hidden honeypot field. Legitimate users never fill it.
    if (String(formData.get("website") || "").trim()) {
        return { error: "Unable to complete registration. Please try again." };
    }

    const name = String(formData.get("name") || "").trim();
    const email = String(formData.get("email") || "").trim().toLowerCase();
    const password = String(formData.get("password") || "");
    const confirmPassword = String(formData.get("confirmPassword") || "");

    if (!name || name.length < 2 || name.length > 80) {
        return { error: "Enter a valid name between 2 and 80 characters." };
    }

    if (!EMAIL_REGEX.test(email) || email.length > 254) {
        return { error: "Enter a valid email address." };
    }

    if (password.length < 4) {
        return { error: "Password must be at least 4 characters long." };
    }

    if (password.length > 128) {
        return { error: "Password must not exceed 128 characters." };
    }

    if (password !== confirmPassword) {
        return { error: "Passwords do not match." };
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
        return { error: "An account with this email already exists." };
    }

    try {
        const user = await registerUser(email, password, name);
        return createUserSession(user.id, "/jobs");
    } catch (error) {
        console.error("Registration error:", error);
        return { error: "We could not create your account. Please try again." };
    }
}

export default function RegisterPage() {
    const actionData = useActionData<{ error?: string }>();
    const navigation = useNavigation();
    const isSubmitting = navigation.state === "submitting";

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [email, setEmail] = useState("");
    const [clientError, setClientError] = useState("");

    const passwordsMatch = confirmPassword.length === 0 || password === confirmPassword;

    function validateBeforeSubmit() {
        if (!EMAIL_REGEX.test(email.trim()) || email.length > 254) {
            setClientError("Enter a valid email address.");
            return false;
        }

        if (password.length < 4) {
            setClientError("Password must be at least 4 characters long.");
            return false;
        }

        if (password !== confirmPassword) {
            setClientError("Passwords do not match.");
            return false;
        }

        setClientError("");
        return true;
    }

    return (
        <div className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6 lg:flex lg:items-center lg:justify-center">
            <div className="mx-auto w-full max-w-md">
                <Link to="/" className="flex items-center justify-center gap-2" aria-label="ApplyPilot home">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-600 text-sm font-black text-white">AP</span>
                    <span className="text-2xl font-bold tracking-tight text-slate-900">ApplyPilot</span>
                </Link>

                <div className="mt-6 rounded-2xl border border-slate-200 bg-white px-6 py-8 shadow-sm sm:px-10">
                    <div className="text-center">
                        <h1 className="text-xl font-bold text-slate-900">Create your account</h1>
                        <p className="mt-2 text-sm text-slate-500">Start finding better job matches</p>
                    </div>

                    {(actionData?.error || clientError) && (
                        <div role="alert" className="mt-5 rounded-lg border border-burgundy-200 bg-burgundy-50 p-3 text-sm text-burgundy-800">{clientError || actionData?.error}</div>
                    )}

                    <Form method="post" onSubmit={(event) => { if (!validateBeforeSubmit()) event.preventDefault(); }} className="mt-6 space-y-5">
                        {/* Honeypot: visually hidden and intentionally excluded from assistive technology. */}
                        <div className="absolute left-[-9999px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
                            <label htmlFor="website">Website</label>
                            <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
                        </div>

                        <div>
                            <label htmlFor="name" className="block text-sm font-medium text-slate-700">Full name</label>
                            <div className="relative mt-1">
                                <UserRound size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    id="name"
                                    name="name"
                                    type="text"
                                    required
                                    minLength={2}
                                    maxLength={80}
                                    autoComplete="name"
                                    placeholder="John Smith"
                                    className="block w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 shadow-sm focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                                />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="email" className="block text-sm font-medium text-slate-700">Email address</label>
                            <div className="relative mt-1">
                                <Mail size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    id="email"
                                    name="email"
                                    type="email"
                                    required maxLength={254}
                                    autoComplete="email"
                                    autoCapitalize="none"
                                    spellCheck={false}
                                    value={email}
                                    onChange={(event) => { setEmail(event.target.value); setClientError(""); }}
                                    placeholder="you@example.com" className="block w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 shadow-sm focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                                />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="password" className="block text-sm font-medium text-slate-700">Password</label>
                            <div className="relative mt-1">
                                <input
                                    id="password"
                                    name="password"
                                    type={showPassword ? "text" : "password"}
                                    required
                                    minLength={4}
                                    maxLength={128}
                                    autoComplete="new-password"
                                    value={password}
                                    onChange={(event) => { setPassword(event.target.value); setClientError(""); }}
                                    placeholder="Minimum 4 characters"
                                    className="block w-full rounded-xl border border-slate-300 py-2.5 px-3.5 pr-12 text-sm text-slate-900 shadow-sm focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                                />
                                <button type="button" onClick={() => setShowPassword((visible) => !visible)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 cursor-pointer" aria-label={showPassword ? "Hide password" : "Show password"}>
                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                            {password.length > 0 && password.length < 4 &&
                                <p className="mt-1.5 text-xs text-burgundy-700">Password must be at least 4 characters.</p>
                            }
                        </div>

                        <div>
                            <label htmlFor="confirmPassword" className="block text-sm font-medium text-slate-700">Confirm password</label>
                            <div className="relative mt-1">
                                <input
                                    id="confirmPassword"
                                    name="confirmPassword"
                                    type={showConfirmPassword ? "text" : "password"}
                                    required minLength={4}
                                    maxLength={128}
                                    autoComplete="new-password"
                                    value={confirmPassword}
                                    onChange={(event) => { setConfirmPassword(event.target.value); setClientError(""); }}
                                    placeholder="Re-enter your password"
                                    className={`block w-full rounded-xl border py-2.5 px-3.5 pr-12 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-1 ${passwordsMatch ? "border-slate-300 focus:border-teal-600 focus:ring-teal-600" : "border-burgundy-700 focus:border-burgundy-700 focus:ring-burgundy-700"}`}
                                />
                                <button type="button" onClick={() => setShowConfirmPassword((visible) => !visible)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 cursor-pointer" aria-label={showConfirmPassword ? "Hide confirmed password" : "Show confirmed password"}>
                                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                            {!passwordsMatch && <p className="mt-1.5 text-xs text-burgundy-700">Passwords do not match.</p>}
                        </div>

                        <button type="submit" disabled={isSubmitting} className="flex w-full justify-center rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-teal-700 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50">
                            {isSubmitting ? "Creating account..." : "Create account"}
                        </button>
                    </Form>

                    <div className="mt-6"><div className="relative"><div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200" /></div><div className="relative flex justify-center text-xs uppercase"><span className="bg-white px-2 text-slate-400">Or continue with</span></div></div>
                        <a href="/api/auth/google" className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50">
                            <svg className="h-4 w-4" viewBox="0 0 24 24">
                                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                            </svg>
                            Continue with Google
                        </a>
                    </div>

                    <p className="mt-6 text-center text-sm text-slate-500">Already have an account?
                        <Link to="/login" className="font-bold text-teal-700 hover:text-teal-800"> Sign in</Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
