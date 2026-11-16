"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FileText, ListChecks, Paperclip, Plus, Trash2, X, Briefcase, Check } from "lucide-react";
import { api, extractError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/page-kit";
import { cn } from "@/lib/utils";

type JobType = "freelance" | "survey";
interface SurveyQ {
  question: string;
  options: string[];
  correct: number; // index of the correct option
}

const MAX_FILE_MB = 2;
// TODO: replace with a real skill picker once the skills endpoint is known.
const DEFAULT_SKILL_IDS = [1];

const emptyQuestion = (): SurveyQ => ({ question: "", options: ["", "", ""], correct: 0 });

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
      <div>
        <h2 className="font-semibold">{title}</h2>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor} className="text-[13px] font-medium">
        {label}
      </Label>
      {children}
    </div>
  );
}

export default function PostJobPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    deadline: "",
    budget_min: "",
    budget_max: "",
    min_level: "1",
    allow_ai: false,
    job_type: "freelance" as JobType,
  });
  const [file, setFile] = useState<File | null>(null);
  const [questions, setQuestions] = useState<SurveyQ[]>([emptyQuestion()]);

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  const updateQ = (i: number, patch: Partial<SurveyQ>) =>
    setQuestions((qs) => qs.map((q, idx) => (idx === i ? { ...q, ...patch } : q)));
  const updateOption = (qi: number, oi: number, v: string) =>
    setQuestions((qs) =>
      qs.map((q, idx) => (idx === qi ? { ...q, options: q.options.map((o, j) => (j === oi ? v : o)) } : q)),
    );
  const addOption = (qi: number) =>
    setQuestions((qs) => qs.map((q, idx) => (idx === qi && q.options.length < 5 ? { ...q, options: [...q.options, ""] } : q)));
  const removeOption = (qi: number, oi: number) =>
    setQuestions((qs) =>
      qs.map((q, idx) => {
        if (idx !== qi || q.options.length <= 2) return q;
        const options = q.options.filter((_, j) => j !== oi);
        const correct = q.correct === oi ? 0 : q.correct > oi ? q.correct - 1 : q.correct;
        return { ...q, options, correct };
      }),
    );

  function onFile(f: File | null) {
    if (f && f.size > MAX_FILE_MB * 1024 * 1024) {
      toast.error(`File is too large. Max ${MAX_FILE_MB}MB.`);
      return;
    }
    setFile(f);
  }

  function validate(): string | null {
    const min = Number(form.budget_min);
    const max = Number(form.budget_max);
    if (max < min) return "Maximum budget can't be lower than the minimum.";
    if (new Date(form.deadline).getTime() <= Date.now()) return "Deadline must be in the future.";
    if (form.job_type === "survey") {
      for (const [i, q] of questions.entries()) {
        if (!q.question.trim()) return `Question ${i + 1} is empty.`;
        if (q.options.some((o) => !o.trim())) return `Fill in every option for question ${i + 1}.`;
      }
    }
    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const problem = validate();
    if (problem) return toast.error(problem);

    setLoading(true);
    const fd = new FormData();
    fd.append("title", form.title.trim());
    fd.append("description", form.description.trim());
    fd.append("deadline", form.deadline);
    fd.append("budget_min", form.budget_min);
    fd.append("budget_max", form.budget_max);
    fd.append("min_level", form.min_level);
    fd.append("allow_ai", String(form.allow_ai));
    fd.append("job_type", form.job_type);
    fd.append("required_skill_ids", JSON.stringify(DEFAULT_SKILL_IDS));
    if (form.job_type === "survey") {
      fd.append(
        "survey_questions",
        JSON.stringify(
          questions.map((q, i) => ({
            id: i + 1,
            type: "multiple_choice",
            question: q.question.trim(),
            options: q.options.map((o) => o.trim()),
            correct_answer: q.options[q.correct].trim(),
          })),
        ),
      );
    }
    if (file) fd.append("attachment", file);

    try {
      await api.post("/api/jobs/", fd, { headers: { "Content-Type": "multipart/form-data" } });
      toast.success("Job posted!");
      router.push("/client/dashboard");
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(false);
    }
  }

  const types: { id: JobType; title: string; text: string; icon: typeof Briefcase }[] = [
    { id: "freelance", title: "Freelance project", text: "Writing, design, dev and other custom work", icon: Briefcase },
    { id: "survey", title: "Survey / micro-task", text: "Quick questions workers answer for pay", icon: ListChecks },
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Post a job"
        description="Describe the work and workers will bid on it."
        backHref="/client/dashboard"
        backLabel="My Jobs"
      />

      <form onSubmit={handleSubmit} className="space-y-5">
        <Section title="What are you posting?">
          <div className="grid gap-3 sm:grid-cols-2" role="radiogroup">
            {types.map(({ id, title, text, icon: Icon }) => {
              const active = form.job_type === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => set("job_type", id)}
                  className={cn(
                    "flex items-start gap-3 rounded-xl border p-4 text-left transition",
                    active ? "border-primary bg-primary/5 ring-4 ring-primary/10" : "hover:border-primary/40 hover:bg-muted/50",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                      active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                    )}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">{title}</span>
                    <span className="block text-xs text-muted-foreground">{text}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </Section>

        <Section title="Details">
          <Field label="Job title" htmlFor="title">
            <Input
              id="title"
              required
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder="e.g. Write a 1,000-word blog post on solar energy"
              className="h-11 rounded-xl"
            />
          </Field>
          <Field label="Description" htmlFor="description">
            <Textarea
              id="description"
              required
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              placeholder="What needs to be done? Include requirements, format and anything the worker should know."
              className="min-h-[130px]"
            />
          </Field>

          <Field label={`Attachment (optional, max ${MAX_FILE_MB}MB)`}>
            {file ? (
              <div className="flex items-center justify-between gap-3 rounded-xl border bg-muted/40 px-3.5 py-2.5 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  <FileText className="h-4 w-4 shrink-0 text-primary" />
                  <span className="truncate">{file.name}</span>
                </span>
                <button type="button" onClick={() => setFile(null)} aria-label="Remove file" className="text-muted-foreground hover:text-foreground">
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed py-6 text-sm text-muted-foreground transition hover:border-primary/50 hover:bg-primary/5 hover:text-primary">
                <Paperclip className="h-4 w-4" /> Click to attach a brief or document
                <input type="file" className="hidden" onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
              </label>
            )}
          </Field>
        </Section>

        <Section title="Budget & timing">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Min budget (KES)" htmlFor="bmin">
              <Input id="bmin" type="number" inputMode="numeric" min="1" required value={form.budget_min} onChange={(e) => set("budget_min", e.target.value)} className="h-11 rounded-xl" />
            </Field>
            <Field label="Max budget (KES)" htmlFor="bmax">
              <Input id="bmax" type="number" inputMode="numeric" min="1" required value={form.budget_max} onChange={(e) => set("budget_max", e.target.value)} className="h-11 rounded-xl" />
            </Field>
            <Field label="Deadline" htmlFor="deadline">
              <Input id="deadline" type="datetime-local" required value={form.deadline} onChange={(e) => set("deadline", e.target.value)} className="h-11 rounded-xl" />
            </Field>
            <Field label="Minimum worker level" htmlFor="level">
              <Input id="level" type="number" min="1" required value={form.min_level} onChange={(e) => set("min_level", e.target.value)} className="h-11 rounded-xl" />
            </Field>
          </div>
        </Section>

        <Section title="Preferences">
          <label htmlFor="allow-ai" className="flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition hover:bg-muted/40">
            <input
              id="allow-ai"
              type="checkbox"
              className="mt-0.5 h-5 w-5 accent-[#6B4EFF]"
              checked={form.allow_ai}
              onChange={(e) => set("allow_ai", e.target.checked)}
            />
            <span>
              <span className="block text-sm font-medium">Allow AI-generated content</span>
              <span className="block text-xs text-muted-foreground">
                Leave off if you want human-written work. You can scan deliveries for AI later.
              </span>
            </span>
          </label>
        </Section>

        {form.job_type === "survey" && (
          <Section title="Survey questions" hint="Tap the circle beside an option to mark it as the correct answer.">
            {questions.map((q, qi) => (
              <div key={qi} className="space-y-3 rounded-xl border bg-muted/30 p-4">
                <div className="flex items-center justify-between">
                  <Label className="text-[13px] font-semibold">Question {qi + 1}</Label>
                  {questions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setQuestions((qs) => qs.filter((_, i) => i !== qi))}
                      className="text-muted-foreground transition hover:text-destructive"
                      aria-label={`Remove question ${qi + 1}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <Input
                  value={q.question}
                  onChange={(e) => updateQ(qi, { question: e.target.value })}
                  placeholder="Enter the question…"
                  className="h-11 rounded-xl bg-background"
                />
                <div className="space-y-2">
                  {q.options.map((opt, oi) => (
                    <div key={oi} className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateQ(qi, { correct: oi })}
                        aria-label={`Mark option ${oi + 1} as correct`}
                        aria-pressed={q.correct === oi}
                        className={cn(
                          "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition",
                          q.correct === oi ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40",
                        )}
                      >
                        {q.correct === oi && <Check className="h-3.5 w-3.5" />}
                      </button>
                      <Input
                        value={opt}
                        onChange={(e) => updateOption(qi, oi, e.target.value)}
                        placeholder={`Option ${oi + 1}`}
                        className="h-10 rounded-lg bg-background"
                      />
                      {q.options.length > 2 && (
                        <button type="button" onClick={() => removeOption(qi, oi)} aria-label="Remove option" className="text-muted-foreground hover:text-destructive">
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                  {q.options.length < 5 && (
                    <button type="button" onClick={() => addOption(qi)} className="text-xs font-medium text-primary hover:underline">
                      + Add option
                    </button>
                  )}
                </div>
              </div>
            ))}
            <Button type="button" variant="outline" className="w-full rounded-xl" onClick={() => setQuestions((qs) => [...qs, emptyQuestion()])}>
              <Plus className="mr-1.5 h-4 w-4" /> Add question
            </Button>
          </Section>
        )}

        <Button type="submit" disabled={loading} className="h-12 w-full rounded-xl text-[15px] font-semibold">
          {loading ? "Posting…" : "Post job"}
        </Button>
      </form>
    </div>
  );
}