import { ShieldCheck } from "lucide-react";
import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";
import { VerifySearchClient } from "@/components/VerifySearchClient";
import { OfflineCredentialVerifier } from "@/components/OfflineCredentialVerifier";
import { getSessionUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function VerifyIndexPage() {
  const [user, locale] = await Promise.all([getSessionUser(), getServerLocale()]);

  return (
    <>
      <PortalHeader locale={locale} user={user} />
      <main
        id="main-content"
        className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6"
      >
        <div className="card-surface rounded-md overflow-hidden">
          <div className="hero-panel px-7 py-8 border-0 border-b border-edge-strong">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#c9a44c] mb-2">
              <ShieldCheck className="w-4 h-4" />
              <span>Public Verification Service · No Login Required</span>
            </div>
            <h1 className="font-editorial text-3xl font-semibold text-[#eceae3]">
              {locale === "hi"
                ? "आईएमडी क्यूआर एवं क्रिप्टोग्राफ़िक प्रमाणपत्र सत्यापन"
                : "IMD Certificate & Cryptographic Verification"}
            </h1>
            <p className="text-sm text-[#b7beb8] mt-2 leading-relaxed">
              {locale === "hi"
                ? "लाइव डेटाबेस सत्यापन के लिए प्रमाणपत्र आईडी दर्ज करें, या ऑफ़लाइन/एयर-गैप्ड पुष्टि के लिए नीचे हस्ताक्षरित JSON अपलोड करें।"
                : "Enter a VidyaSathi certificate code for live registry verification, or paste/upload a signed Open Badges 3.0 JSON credential below for offline verification."}
            </p>
          </div>
          <div className="p-7">
            <VerifySearchClient locale={locale} />
          </div>
        </div>

        <OfflineCredentialVerifier locale={locale} />
      </main>
      <PortalFooter locale={locale} />
    </>
  );
}
