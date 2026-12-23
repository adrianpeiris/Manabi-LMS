"use client";

import React, { useState } from "react";
import { KeyRound, RotateCcw, Sparkles, X } from "lucide-react";

interface NeuralSettingsModalProps {
  open: boolean;
  aiConfigured: boolean;
  currentModel: string;
  onClose: () => void;
  onAction: (payload: Record<string, unknown>) => Promise<Record<string, unknown>>;
}

export default function NeuralSettingsModal({
  open,
  aiConfigured,
  currentModel,
  onClose,
  onAction,
}: NeuralSettingsModalProps) {
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState(currentModel || "gemini-2.5-flash");
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  async function saveKey(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onAction({ action: "set_key", apiKey, model });
      setApiKey("");
      onClose();
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    setSaving(true);
    try {
      await onAction({ action: "reset" });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900">
              Manabi AI Engine Settings
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs space-y-1">
          <div className="flex justify-between">
            <span className="text-slate-500">Current Mode:</span>
            <span
              className={`font-mono font-bold ${
                aiConfigured ? "text-emerald-700" : "text-amber-700"
              }`}
            >
              {aiConfigured ? `LIVE GEMINI (${currentModel})` : "BUILT-IN LOCAL AI"}
            </span>
          </div>
          <p className="text-[11px] text-slate-600 leading-relaxed">
            All LMS AI features (Course Generator, Pre-Flight Rubric Coach,
            AI Co-Grader, Paragraph Lens, Oral Defense, AI TA) work out of the
            box. Add a Gemini API key below for live Gemini model generation.
          </p>
        </div>

        <form onSubmit={saveKey} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Gemini API Key
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={aiConfigured ? "•••••••• (replace key)" : "AIza..."}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Model
            </label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
            >
              <option value="gemini-2.5-flash">gemini-2.5-flash</option>
              <option value="gemini-2.5-pro">gemini-2.5-pro</option>
            </select>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={handleReset}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset LMS Data
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Save Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
