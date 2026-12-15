import { trackEvent } from "@/lib/analytics";
import { captureReferral, referralNote } from "@/lib/enquiryAttribution";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Mail, MapPin, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const contactInfo = [
  { icon: Mail, label: "Email", value: "colin@industryarmymarketing.com" },
  { icon: MapPin, label: "Address", value: "3645 Kingsway, Vancouver, BC V5R 5M1, Canada" },
];

const trades = [
  "Roofing","Framing","Drywall","Plumbing","Electrical","HVAC","Excavation",
  "Painting","Steel Stud","Foundations","Landscaping","Snow Removal",
  "Interior Design","General Contracting","Mining / Logistics","Health & Wellness","Other",
];

const leadSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(100, "Name is too long"),
  email: z.string().trim().email("Enter a valid email").max(255),
  phone: z
    .string()
    .trim()
    .max(40, "Phone is too long")
    .regex(/^[+()\-\s\d]*$/, "Phone has invalid characters")
    .optional()
    .or(z.literal("")),
  trade: z.string().trim().min(1, "Pick your trade").max(60),
  city: z.string().trim().min(2, "City is required").max(80),
  message: z.string().trim().min(10, "Tell us a bit more (min 10 characters)").max(2000),
  // Honeypot — must be empty
  website: z.string().max(0, "Spam detected").optional().or(z.literal("")),
});

export type LeadPayload = Omit<z.infer<typeof leadSchema>, "website"> & {
  source: string;
  submittedAt: string;
};

const leadStorageConfigured = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) && !String(import.meta.env.VITE_SUPABASE_URL).includes("placeholder");

const fieldCls = "bg-card border-border focus:border-primary";
const errCls = "text-destructive text-xs mt-1";

interface ContactSectionProps {
  source?: string;
  defaultTrade?: string;
  defaultMessage?: string;
  eyebrow?: string;
  title?: string;
  intro?: string;
  submitLabel?: string;
  successDescription?: string;
}

const ContactSection = ({
  source = "contact-page",
  defaultTrade = "",
  defaultMessage = "",
  eyebrow = "Get In Touch",
  title = "Contact Us",
  intro = "Ask about $10/year registration on one hub site, a city-page partnership, guest posting or other marketing services. City-page upgrades require a fit review before activation.",
  submitLabel = "Send Message",
  successDescription = "We'll review your enquiry and contact you about the next step.",
}: ContactSectionProps) => {
  const [params] = useSearchParams();
  // The static page has no query string. Add the guest notice after hydration.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const tierParam = (params.get("tier") || "").toLowerCase();
  const tier: "directory" | "exclusive" | null =
    tierParam === "directory" || tierParam === "exclusive" ? tierParam : null;
  const marketIsVancouver = params.get("market") === "vancouver";
  const request = ["marketing", "branding", "guest-post", "partnership"].includes(params.get("request") || "") ? params.get("request")! : "";
  const guestInterest = mounted && request === "guest-post";
  const requestMessages: Record<string, string> = {
    marketing: marketIsVancouver
      ? "I would like to discuss Vancouver SEO and industry marketing.\nWebsite:\nIndustry and main service:\nCustomers I want to reach:\nWhat I want to improve:\n"
      : "I would like to discuss marketing for my business.",
    branding: "I would like to discuss branding, my website and a useful publishing plan. My business and priorities are:",
    "guest-post": "I understand article submissions are currently closed. I would like to ask about future contributions.\nCompany and public website:\nProposed topic and intended audience:\nOther industries or publications I work with:\nExchange/ticker (only if publicly traded):\nWould I like reopening updates? (optional yes/no):\n",
    partnership: "I would like to discuss a partnership with the IAM network.",
  };
  const prefillMessage = tier === "directory"
    ? "I'd like to register my business on one hub site for $10/year. Please help me choose the relevant industry hub."
    : tier === "exclusive"
      ? "I'm interested in the separate City-Page Partnership. Please review my fit and discuss scope and pricing. The content I can contribute is:"
      : requestMessages[request] || defaultMessage;

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    trade: trades.includes(params.get("industry") || defaultTrade) ? (params.get("industry") || defaultTrade) : "",
    city: marketIsVancouver ? "Vancouver" : "",
    message: prefillMessage,
    website: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [emailDraft, setEmailDraft] = useState("");
  const { toast } = useToast();

  const set = <K extends keyof typeof form>(k: K, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setEmailDraft("");
    if (errors[k]) setErrors((e) => ({ ...e, [k]: "" }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = leadSchema.safeParse(request === "guest-post" ? { ...form, trade: form.trade || "Other", city: form.city || "Not provided" } : form);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const k = String(issue.path[0] ?? "");
        if (k && !fieldErrors[k]) fieldErrors[k] = issue.message;
      }
      setErrors(fieldErrors);
      trackEvent("enquiry_validation_failed", { request: request || "general", mode: leadStorageConfigured ? "stored-lead" : "email-draft" });
      toast({
        title: "Please fix the highlighted fields",
        description: "A few fields need your attention before we can send.",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);
    try {
      const { website: _hp, ...clean } = parsed.data;
      const leadSource = tier ? `pricing-${tier}` : request ? `network-${request}` : source;
      const context = referralNote(captureReferral(), request);
      if (!leadStorageConfigured) {
        const body = [
          `Name: ${clean.name}`, `Reply email: ${clean.email}`,
          `Phone: ${clean.phone || "Not provided"}`, `Trade: ${clean.trade}`,
          `City: ${clean.city}`, `Source: ${leadSource}`, "", clean.message + context,
        ].join("\n");
        trackEvent("enquiry_email_draft_prepared", { request: request || "general" });
        setEmailDraft("mailto:colin@industryarmymarketing.com?subject=" + encodeURIComponent(`IAM enquiry — ${clean.trade} — ${clean.city}`) + "&body=" + encodeURIComponent(body));
        toast({title: "Your email brief is ready", description: "Open the draft below and send it from your mail app. Nothing has been sent yet."});
        return;
      }
      const { error } = await supabase.from("leads").insert({
        name: clean.name,
        email: clean.email,
        phone: clean.phone || null,
        trade: clean.trade,
        city: clean.city,
        message: clean.message + context,
        source: leadSource,
        user_agent: typeof navigator !== "undefined" ? navigator.userAgent : null,
      });
      if (error) throw error;
      trackEvent("enquiry_stored", { request: request || "general", deliveryConfirmed: false });

      toast({
        title: "Enquiry saved",
        description: "Your enquiry was saved. Email notification and recipient receipt have not been confirmed.",
      });
      setForm({ name: "", email: "", phone: "", trade: "", city: "", message: "", website: "" });
      setErrors({});
    } catch (err) {
      console.error("[lead] submit failed", err);
      toast({
        title: "Something went wrong",
        description: "Please try again or email colin@industryarmymarketing.com.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section data-enquiry-mode={leadStorageConfigured ? "stored-lead" : "email-draft"} id="contact" className="py-24 bg-background">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          {guestInterest && <p className="rounded-lg border border-primary p-4 mb-6 text-sm text-foreground">Article submissions are closed. This is an interest enquiry, with optional reopening updates. Include only public business information; do not send identity documents or confidential records.</p>}
          <p className="text-primary uppercase tracking-[0.3em] text-sm font-semibold mb-3">{eyebrow}</p>
          <h2 className="font-display text-5xl md:text-6xl text-foreground">{title}</h2>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 max-w-5xl mx-auto">
          {/* Info */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col gap-8"
          >
            <p className="text-muted-foreground leading-relaxed">{intro}</p>
            {contactInfo.map((item) => (
              <div key={item.label} className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <item.icon className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-foreground font-semibold text-sm">{item.label}</p>
                  {item.label === "Email" ? (
                    <a className="text-primary text-sm underline break-all" href={`mailto:${item.value}`}>{item.value}</a>
                  ) : (
                    <p className="text-muted-foreground text-sm">{item.value}</p>
                  )}
                </div>
              </div>
            ))}
          </motion.div>

          {/* Form */}
          <motion.form
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            onSubmit={handleSubmit}
            noValidate
            className="min-w-0 flex flex-col gap-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Input
                  placeholder="Full name *"
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  aria-invalid={!!errors.name}
                  className={fieldCls}
                />
                {errors.name && <p className={errCls}>{errors.name}</p>}
              </div>
              <div>
                <Input
                  type="email"
                  placeholder="Email *"
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                  aria-invalid={!!errors.email}
                  className={fieldCls}
                />
                {errors.email && <p className={errCls}>{errors.email}</p>}
              </div>
              <div>
                <Input
                  type="tel"
                  placeholder="Phone (optional)"
                  value={form.phone}
                  onChange={(e) => set("phone", e.target.value)}
                  aria-invalid={!!errors.phone}
                  className={fieldCls}
                />
                {errors.phone && <p className={errCls}>{errors.phone}</p>}
              </div>
              <div>
                <Input
                  placeholder={guestInterest ? "City (optional)" : "City *"}
                  value={form.city}
                  onChange={(e) => set("city", e.target.value)}
                  aria-invalid={!!errors.city}
                  className={fieldCls}
                />
                {errors.city && <p className={errCls}>{errors.city}</p>}
              </div>
            </div>
            <div>
              <select
                aria-label="Trade"
                value={form.trade}
                onChange={(e) => set("trade", e.target.value)}
                aria-invalid={!!errors.trade}
                className="min-w-0 max-w-full w-full h-10 rounded-md bg-card border border-border focus:border-primary focus:outline-none px-3 text-sm text-foreground"
              >
                <option value="">{guestInterest ? "Select your industry (optional)" : "Select your trade *"}</option>
                {trades.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              {errors.trade && <p className={errCls}>{errors.trade}</p>}
            </div>
            <div>
              <Textarea
                placeholder="Tell us about your business and what you're looking for... *"
                value={form.message}
                onChange={(e) => set("message", e.target.value)}
                aria-invalid={!!errors.message}
                rows={6}
                className={`${fieldCls} resize-none`}
              />
              {errors.message && <p className={errCls}>{errors.message}</p>}
            </div>
            {/* Honeypot — hidden from users, bots will fill it */}
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={form.website}
              onChange={(e) => set("website", e.target.value)}
              className="hidden"
              aria-hidden="true"
            />
            <Button variant="hero" size="lg" type="submit" disabled={submitting} className="self-end">
              {submitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />{leadStorageConfigured ? "Sending..." : "Preparing..."}</> : leadStorageConfigured ? submitLabel : "Prepare my email brief"}
            </Button>
          {!leadStorageConfigured && <p className="text-sm text-muted-foreground leading-relaxed mt-4">Preparing a brief does not submit a message. Open the draft and send it from your email app to contact IAM.</p>}
            {emailDraft && <div className="mt-5 rounded-lg border border-primary p-4" role="status"><p className="text-sm mb-3">Your brief is ready. Nothing has been sent yet.</p><a href={emailDraft} onClick={() => trackEvent("enquiry_email_draft_open_clicked", { request: request || "general" })} className="inline-flex rounded-md bg-primary text-primary-foreground px-5 py-3 font-semibold">Open my draft email to Colin ↗</a><p className="text-xs text-muted-foreground mt-3">Review and send the message in your mail app. Prefer a new message? Email colin@industryarmymarketing.com.</p></div>}
          </motion.form>
        </div>
      </div>
    </section>
  );
};

export default ContactSection;
