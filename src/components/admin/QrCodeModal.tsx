import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, ExternalLink, QrCode, X } from 'lucide-react';
import { EvaluationForm } from '../../types';

interface QrCodeModalProps {
  form: EvaluationForm;
  onClose: () => void;
  onOpenStudentView: (formId: string) => void;
}

export const QrCodeModal: React.FC<QrCodeModalProps> = ({
  form,
  onClose,
  onOpenStudentView,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const shareUrl = `${window.location.origin}${window.location.pathname}#/form/${form.id}`;

  useEffect(() => {
    QRCode.toDataURL(shareUrl, {
      width: 320,
      margin: 2,
      color: { dark: '#1e293b', light: '#ffffff' },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [shareUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback
      window.prompt('아래 링크를 복사하세요:', shareUrl);
    }
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `QR_${form.title.slice(0, 25)}.png`;
    a.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">학생 배포 링크 & QR코드</h3>
              <p className="text-xs text-slate-500 line-clamp-1">{form.title}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 flex flex-col items-center rounded-2xl border border-slate-100 bg-slate-50 p-6">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt="학생 접속 QR코드"
              className="h-52 w-52 rounded-xl border border-slate-200 bg-white p-2 shadow-xs"
            />
          ) : (
            <div className="h-52 w-52 animate-pulse rounded-xl bg-slate-200" />
          )}
          <p className="mt-3 text-center text-xs text-slate-500">
            교실 TV나 PPT에 QR코드를 띄워두면 학생들이 태블릿·스마트폰으로 바로 접속할 수 있습니다.
          </p>
        </div>

        <div className="mt-4">
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            학생 접속 링크
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 outline-none"
            />
            <button
              onClick={handleCopy}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  복사됨
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  복사
                </>
              )}
            </button>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-2">
          <button
            onClick={handleDownloadQr}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            QR 이미지 저장
          </button>
          <button
            onClick={() => {
              onClose();
              onOpenStudentView(form.id);
            }}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 cursor-pointer"
          >
            <ExternalLink className="h-4 w-4" />
            학생 화면 미리보기
          </button>
        </div>
      </div>
    </div>
  );
};
