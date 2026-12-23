"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { jsPDF } from "jspdf";
import { AlertTriangle, Award, Download, ShieldCheck } from "lucide-react";
import { pickLocalized, type Locale } from "@/lib/i18n";
import { formatDate } from "@/lib/format";

export interface CertificateViewData {
  code: string;
  scorePct: number;
  issuedAt: string;
  revokedAt: string | null;
  traineeName: string;
  traineeCadre: string;
  traineeDesignation: string;
  traineeDivision: string;
  courseTitleEn: string;
  courseTitleHi: string;
  competencyCode: string;
  competencyNameEn: string;
  competencyNameHi: string;
  trainerName: string;
}

interface CertificateViewClientProps {
  cert: CertificateViewData;
  locale: Locale;
}

export function CertificateViewClient({ cert, locale }: CertificateViewClientProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [exporting, setExporting] = useState(false);

  const verifyUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/verify/${cert.code}`
      : `https://vidyasathi.imd.gov.in/verify/${cert.code}`;

  useEffect(() => {
    void QRCode.toDataURL(verifyUrl, {
      width: 220,
      margin: 1,
      color: { dark: "#0b2545", light: "#ffffff" },
    }).then(setQrDataUrl);
  }, [verifyUrl]);

  async function handleDownloadPdf() {
    setExporting(true);
    try {
      const qr =
        qrDataUrl ||
        (await QRCode.toDataURL(verifyUrl, {
          width: 240,
          margin: 1,
          color: { dark: "#0b2545", light: "#ffffff" },
        }));

      const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4",
      });

      // Outer border
      doc.setDrawColor(11, 37, 69);
      doc.setLineWidth(1.5);
      doc.rect(10, 10, 277, 190);
      doc.setDrawColor(14, 116, 144);
      doc.setLineWidth(0.5);
      doc.rect(14, 14, 269, 182);

      // Tricolor top strip
      doc.setFillColor(255, 153, 51);
      doc.rect(14, 14, 89.66, 3.5, "F");
      doc.setFillColor(255, 255, 255);
      doc.rect(103.66, 14, 89.66, 3.5, "F");
      doc.setFillColor(19, 136, 8);
      doc.rect(193.32, 14, 89.68, 3.5, "F");

      // Header
      doc.setTextColor(11, 37, 69);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text("GOVERNMENT OF INDIA  |  MINISTRY OF EARTH SCIENCES (MoES)", 148.5, 32, {
        align: "center",
      });
      doc.setFontSize(11);
      doc.setTextColor(14, 116, 144);
      doc.text("INDIA METEOROLOGICAL DEPARTMENT (IMD) — VIDYASATHI", 148.5, 40, {
        align: "center",
      });

      doc.setTextColor(11, 37, 69);
      doc.setFontSize(26);
      doc.text("CERTIFICATE OF COMPETENCY", 148.5, 58, { align: "center" });

      if (cert.revokedAt) {
        doc.setTextColor(185, 28, 28);
        doc.setFontSize(14);
        doc.text("STATUS: REVOKED", 148.5, 67, { align: "center" });
      }

      doc.setTextColor(71, 85, 105);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(12);
      doc.text("This is to certify that", 148.5, 79, { align: "center" });

      doc.setTextColor(11, 37, 69);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(24);
      doc.text(cert.traineeName, 148.5, 92, { align: "center" });

      doc.setTextColor(71, 85, 105);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      const roleLine = [cert.traineeCadre, cert.traineeDesignation, cert.traineeDivision]
        .filter(Boolean)
        .join("  ·  ");
      doc.text(roleLine, 148.5, 100, { align: "center" });

      doc.text("has successfully completed the capacity-building course", 148.5, 112, {
        align: "center",
      });

      doc.setTextColor(14, 116, 144);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      doc.text(cert.courseTitleEn, 148.5, 123, { align: "center", maxWidth: 230 });

      doc.setTextColor(11, 37, 69);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.text(
        `Competency: ${cert.competencyCode} — ${cert.competencyNameEn}   |   Score: ${cert.scorePct.toFixed(1)}%`,
        148.5,
        134,
        { align: "center" }
      );

      // Footer info & QR
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text(`Certificate ID: ${cert.code}`, 28, 162);
      doc.setFont("helvetica", "normal");
      doc.text(`Issued On: ${formatDate(cert.issuedAt, "en")}`, 28, 169);
      doc.text(`Issuing Faculty: ${cert.trainerName}`, 28, 176);

      doc.addImage(qr, "PNG", 232, 146, 36, 36);
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text("Scan to verify live", 250, 186, { align: "center" });

      doc.save(`${cert.code}.pdf`);
    } finally {
      setExporting(false);
    }
  }

  return (
    <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/trainee"
          className="text-xs font-semibold text-[#0e7490] hover:underline"
        >
          ← Back to Trainee LMS
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={exporting}
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#0b2545] hover:bg-[#133c6b] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            {exporting ? "Generating PDF..." : "Download A4 Landscape PDF"}
          </button>
          <Link
            href={`/verify/${cert.code}`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-[#0b2545] text-xs font-semibold"
          >
            <ShieldCheck className="w-4 h-4 text-[#0e7490]" />
            Public Verification Link
          </Link>
        </div>
      </div>

      {/* Printable Certificate Canvas */}
      <article className="bg-white border-4 border-[#0b2545] rounded-lg shadow-md overflow-hidden">
        <div className="tricolor-strip" />
        <div className="p-8 sm:p-12 border-4 border-[#e0f2fe] m-2 rounded space-y-6 text-center">
          {cert.revokedAt && (
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded bg-red-100 border border-red-300 text-red-800 text-xs font-bold uppercase">
              <AlertTriangle className="w-4 h-4" />
              Revoked Credential
            </div>
          )}

          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-widest text-slate-600">
              Government of India · Ministry of Earth Sciences (MoES)
            </p>
            <p className="text-sm font-bold text-[#0e7490]">
              India Meteorological Department (IMD) · VidyaSathi Capacity Connect
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0b2545] tracking-tight pt-3">
              {locale === "hi" ? "दक्षता प्रमाणपत्र" : "Certificate of Competency"}
            </h1>
          </div>

          <div className="space-y-2 py-2">
            <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">
              {locale === "hi" ? "यह प्रमाणित किया जाता है कि" : "This is to certify that"}
            </p>
            <p className="text-3xl font-extrabold text-[#0b2545]">{cert.traineeName}</p>
            <p className="text-xs sm:text-sm text-slate-600">
              {[cert.traineeCadre, cert.traineeDesignation, cert.traineeDivision]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>

          <div className="space-y-2 py-2 border-y border-slate-200 max-w-2xl mx-auto">
            <p className="text-xs text-slate-500">
              {locale === "hi"
                ? "ने निम्नलिखित क्षमता-निर्माण पाठ्यक्रम सफलतापूर्वक पूर्ण किया:"
                : "has successfully completed the operational capacity-building course"}
            </p>
            <p className="text-xl font-bold text-[#0e7490]">
              {pickLocalized(locale, cert.courseTitleEn, cert.courseTitleHi)}
            </p>
            <p className="text-xs font-semibold text-[#0b2545]">
              {cert.competencyCode} —{" "}
              {pickLocalized(locale, cert.competencyNameEn, cert.competencyNameHi)} · Score:{" "}
              <strong>{cert.scorePct.toFixed(1)}%</strong>
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pt-4 text-left">
            <div className="space-y-1 text-xs">
              <div className="inline-flex items-center gap-1.5 text-emerald-700 font-bold mb-1">
                <Award className="w-4 h-4" />
                Verified Credential
              </div>
              <p className="font-mono font-bold text-[#0b2545]">{cert.code}</p>
              <p className="text-slate-600">Issued On: {formatDate(cert.issuedAt, locale)}</p>
              <p className="text-slate-600">Issuing Faculty: {cert.trainerName}</p>
            </div>

            <div className="flex flex-col items-center">
              {qrDataUrl && (
                <img
                  src={qrDataUrl}
                  alt={`QR Code for ${cert.code}`}
                  className="w-28 h-28 border border-slate-300 rounded bg-white p-1"
                />
              )}
              <span className="text-[10px] text-slate-500 mt-1">Scan to verify live</span>
            </div>
          </div>
        </div>
      </article>
    </main>
  );
}
