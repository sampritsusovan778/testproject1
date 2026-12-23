import Link from "next/link";
import { ArrowRight, Building2, GraduationCap, Presentation, ShieldCheck } from "lucide-react";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function LoginHubPage() {
  const locale = await getServerLocale();

  const cards = [
    {
      role: "TRAINEE",
      href: "/login/trainee",
      title: locale === "hi" ? "प्रशिक्षु एलएमएस पोर्टल" : "Trainee LMS Portal",
      desc:
        locale === "hi"
          ? "बेसलाइन निदान, दक्षता-आधारित पाठ्यक्रम, प्रॉक्टर्ड MCQ और सत्यापन योग्य QR प्रमाणपत्र।"
          : "Access baseline diagnostics, competency-mapped courses, proctored assessments, and verifiable QR certificates.",
      accent: "bg-[#0c2d57]",
      border: "border-[#0c2d57]",
      btn: "bg-[#0c2d57] hover:bg-[#154c8a]",
      icon: GraduationCap,
      badge: "Portal 2 · Learner",
    },
    {
      role: "TRAINER",
      href: "/login/trainer",
      title: locale === "hi" ? "प्रशिक्षक / संकाय स्टूडियो" : "Trainer / Faculty Studio",
      desc:
        locale === "hi"
          ? "द्विभाषी पाठ्यक्रम निर्माण, 25 MB पुस्तकालय, प्रॉक्टर्ड MCQ और अखंडता ऑडिट डैशबोर्ड।"
          : "Author bilingual courses, manage the 25 MB shared library, launch proctored MCQs, and audit integrity logs.",
      accent: "bg-[#ea580c]",
      border: "border-[#ea580c]",
      btn: "bg-[#ea580c] hover:bg-[#c2410c]",
      icon: Presentation,
      badge: "Portal 1 · Faculty",
    },
    {
      role: "ADMIN",
      href: "/login/admin",
      title: locale === "hi" ? "प्रशासक नोडल कमांड" : "Admin Nodal Command",
      desc:
        locale === "hi"
          ? "खाता अनुमोदन, प्रभाग-स्तरीय हीटमैप, बुलेटिन CMS और प्रमाणपत्र निरस्तीकरण नियंत्रण।"
          : "Approve faculty and trainee accounts, oversee competency telemetry, manage bulletins, and revoke credentials.",
      accent: "bg-[#1e293b]",
      border: "border-[#1e293b]",
      btn: "bg-[#1e293b] hover:bg-slate-800",
      icon: Building2,
      badge: "Portal 3 · Nodal IT",
    },
  ];

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="space-y-2 max-w-2xl">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#154c8a]">
          <ShieldCheck className="w-4 h-4 text-[#15803d]" />
          <span>Role-Separated Authentication Gateway</span>
        </div>
        <h1 className="text-3xl font-extrabold text-[#0c2d57]">
          {locale === "hi" ? "अपना पोर्टल चुनें (साइन इन)" : "Select Your Institutional Portal"}
        </h1>
        <p className="text-sm text-slate-600">
          {locale === "hi"
            ? "सर्वर स्तर पर सख्त भूमिका सत्यापन (`vs_session` HttpOnly कुकी) लागू है।"
            : "Cross-portal sign-ins are strictly blocked server-side (HTTP 403) using signed vs_session HttpOnly cookies."}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.role}
              className={`bg-white border-2 ${c.border} rounded-lg shadow-xs overflow-hidden flex flex-col justify-between`}
            >
              <div>
                <div className={`${c.accent} text-white px-5 py-4 flex items-center justify-between`}>
                  <Icon className="w-6 h-6" />
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white/15">
                    {c.badge}
                  </span>
                </div>
                <div className="p-5 space-y-2">
                  <h2 className="text-lg font-extrabold text-[#0c2d57]">{c.title}</h2>
                  <p className="text-xs text-slate-600 leading-relaxed">{c.desc}</p>
                </div>
              </div>
              <div className="p-5 pt-0">
                <Link
                  href={c.href}
                  className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-white text-xs font-bold transition-colors ${c.btn}`}
                >
                  <span>{locale === "hi" ? "साइन इन कंसोल खोलें" : `Sign In as ${c.role}`}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      <div className="text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
        <span>
          {locale === "hi" ? "नए उपयोगकर्ता हैं?" : "New to VidyaSathi?"}{" "}
          <Link href="/signup" className="font-bold text-[#ea580c] hover:underline">
            {locale === "hi" ? "पंजीकरण हब पर जाएँ" : "Register for a Trainee or Trainer account →"}
          </Link>
        </span>
        <Link href="/verify" className="font-semibold text-[#15803d] hover:underline">
          Zero-login Certificate Verification (/verify)
        </Link>
      </div>
    </main>
  );
}
