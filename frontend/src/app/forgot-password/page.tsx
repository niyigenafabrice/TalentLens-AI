"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import axios from "axios";
import { API_BASE_URL } from "../../lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setMessage("");
    setError("");
    setLoading(true);
    try {
      const response = await axios.post(`${API_BASE_URL}/auth/forgot-password`, { email });
      setMessage(response.data.message);
    } catch (requestError: any) {
      setError(requestError.response?.data?.message || "Could not send the request. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "#f1f5f9", fontFamily: "'Segoe UI', sans-serif" }}>
      <form onSubmit={submit} style={{ width: "100%", maxWidth: 440, boxSizing: "border-box", padding: 36, background: "white", borderRadius: 18, boxShadow: "0 12px 40px rgba(15,23,42,.1)" }}>
        <div style={{ color: "#1d4ed8", fontSize: 13, fontWeight: 800, letterSpacing: 1 }}>TALENTLENS</div>
        <h1 style={{ color: "#0f172a", fontSize: 27, margin: "12px 0 8px" }}>Forgot your password?</h1>
        <p style={{ color: "#64748b", lineHeight: 1.6, margin: "0 0 24px" }}>Enter the email address on your account. We’ll send you a password reset link if the account exists.</p>
        {message && <div role="status" style={{ padding: 13, marginBottom: 18, borderRadius: 9, background: "#dcfce7", color: "#166534", fontSize: 14 }}>{message}</div>}
        {error && <div role="alert" style={{ padding: 13, marginBottom: 18, borderRadius: 9, background: "#fee2e2", color: "#b91c1c", fontSize: 14 }}>{error}</div>}
        <label htmlFor="email" style={{ display: "block", color: "#334155", fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Email address</label>
        <input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" style={{ width: "100%", boxSizing: "border-box", padding: 13, border: "1px solid #cbd5e1", borderRadius: 9, fontSize: 15, marginBottom: 18 }} />
        <button type="submit" disabled={loading} style={{ width: "100%", padding: 14, border: 0, borderRadius: 9, background: loading ? "#93c5fd" : "#1d4ed8", color: "white", fontWeight: 700, fontSize: 15, cursor: loading ? "wait" : "pointer" }}>{loading ? "Sending..." : "Send reset link"}</button>
        <p style={{ textAlign: "center", margin: "22px 0 0", fontSize: 14 }}><a href="/hr-login" style={{ color: "#1d4ed8", fontWeight: 700, textDecoration: "none" }}>Back to sign in</a></p>
      </form>
    </main>
  );
}
