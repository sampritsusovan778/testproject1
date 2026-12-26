import { ShieldCheck } from "lucide-react";
import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";
import { VerifySearchClient } from "@/components/VerifySearchClient";
import { getSessionUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function VerifyIndexPage() {
  const [user, locale] = await Promise.all([getSessionUser(), getServerLocale()]);

  return (
    <>
      <PortalHeader locale={locale} user={user} />
      <main id="main-content" className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="card-surface rounded-md overflow-hidden">
          <div className="hero-panel px-7 py-8 border-0 border-b border-edge-strong">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#c9a44c] mb-2">
              <ShieldCheck className="w-4 h-4" />
              <span>Public Verification Service · No Login Required</span>
            </div>
            <h1 className="font-editorial text-3xl font-semibold text-[#eceae3]">
              {locale === "hi"
                ? "आईएमडी क्यूआर प्रमाणपत्र सत्यापन"
                : "IMD Certificate & QR Verification"}
            </h1>
            <p className="text-sm text-[#b7beb8] mt-2 leading-relaxed">
              {locale === "hi"
                ? "प्राप्तकर्ता, प्रभाग, पाठ्यक्रम स्कोर और निरस्तीकरण स्थिति की लाइव डेटाबेस पुष्टि के लिए प्रमाणपत्र आईडी दर्ज करें।"
                : "Enter a VidyaSathi certificate code to verify recipient, division, course completion score, issue date, and revocation status live against PostgreSQL."}
            </p>
          </div>
          <div className="p-7">
            <VerifySearchClient locale={locale} />
          </div>
        </div>
      </main>
      <PortalFooter locale={locale} />
    </>
  );
}
