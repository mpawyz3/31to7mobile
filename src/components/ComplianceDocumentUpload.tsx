import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { uploadToB2 } from '../lib/b2Upload';
import { AlertCircle, CheckCircle, Upload, Loader } from 'lucide-react';

interface DocumentUploadProps {
  contractorId: string;
  onSuccess?: () => void;
}

export default function ComplianceDocumentUpload({ contractorId, onSuccess }: DocumentUploadProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState({
    reminder_type: 'tax_clearance',
    document_name: 'Tax Clearance Certificate',
    expiry_date: '',
    market_code: 'UGX',
  });
  const [file, setFile] = useState<File | null>(null);

  const documentTypes = [
    { value: 'tax_clearance', label: 'Tax Clearance Certificate', expires: 12 },
    { value: 'nssf', label: 'NSSF Clearance', expires: 1 },
    { value: 'trading_license', label: 'Trading License', expires: 12 },
    { value: 'business_registration', label: 'Business Registration', expires: 36 },
    { value: 'insurance', label: 'Insurance Certificate', expires: 12 },
    { value: 'audit_report', label: 'Audit Report', expires: 12 },
  ];

  const handleDocTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = documentTypes.find(d => d.value === e.target.value);
    if (selected) {
      setFormData(prev => ({
        ...prev,
        reminder_type: selected.value,
        document_name: selected.label,
      }));
    }
  };

  const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({ ...prev, expiry_date: e.target.value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.expiry_date) {
      setError('Please select expiry date');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let documentUrl = null;

      // Upload file to Backblaze B2 if provided
      if (file) {
        const { publicUrl, error: uploadError } = await uploadToB2(
          file,
          `compliance-documents/${contractorId}`
        );

        if (uploadError) throw new Error(uploadError);
        documentUrl = publicUrl;
      }

      // Save to tax_reminders table
      const { error: insertError } = await supabase
        .from('tax_reminders')
        .insert({
          contractor_id: contractorId,
          market_code: formData.market_code,
          reminder_type: formData.reminder_type,
          document_name: formData.document_name,
          expiry_date: formData.expiry_date,
          document_url: documentUrl,
          status: 'ok',
          auto_reminder_enabled: true,
        });

      if (insertError) throw insertError;

      setSuccess(true);
      setFormData({
        reminder_type: 'tax_clearance',
        document_name: 'Tax Clearance Certificate',
        expiry_date: '',
        market_code: 'UGX',
      });
      setFile(null);

      if (onSuccess) onSuccess();

      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to upload document');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-5 sm:p-6 bg-rose-50 border border-rose-100 rounded-[2rem] flex items-start gap-3 sm:gap-4">
          <AlertCircle className="w-5 h-5 sm:w-6 sm:h-6 text-rose-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-black text-rose-900 text-sm sm:text-base">Error</p>
            <p className="text-rose-700 text-xs sm:text-sm font-medium mt-1">{error}</p>
          </div>
        </div>
      )}

      {success && (
        <div className="p-5 sm:p-6 bg-emerald-50 border border-emerald-100 rounded-[2rem] flex items-start gap-3 sm:gap-4">
          <CheckCircle className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-600 flex-shrink-0 mt-0.5" />
          <p className="text-emerald-900 font-black text-sm sm:text-base">Document uploaded successfully!</p>
        </div>
      )}

      <div className="space-y-5 sm:space-y-6">
        {/* Document Type */}
        <div>
          <label className="block text-xs sm:text-sm font-black text-slate-900 mb-3 uppercase tracking-widest">Document Type *</label>
          <select
            value={formData.reminder_type}
            onChange={handleDocTypeChange}
            className="w-full px-4 sm:px-5 py-3 sm:py-4 border border-slate-200/60 rounded-2xl bg-white text-xs sm:text-sm text-slate-900 font-medium focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all shadow-sm"
          >
            {documentTypes.map(doc => (
              <option key={doc.value} value={doc.value}>{doc.label}</option>
            ))}
          </select>
        </div>

        {/* Expiry Date */}
        <div>
          <label className="block text-xs sm:text-sm font-black text-slate-900 mb-3 uppercase tracking-widest">Expiry Date *</label>
          <input
            type="date"
            value={formData.expiry_date}
            onChange={handleExpiryChange}
            required
            className="w-full px-4 sm:px-5 py-3 sm:py-4 border border-slate-200/60 rounded-2xl bg-white text-xs sm:text-sm text-slate-900 font-medium focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all shadow-sm"
          />
          <p className="text-xs text-slate-500 font-medium mt-2 sm:mt-3">
            You will receive alerts 30 and 7 days before expiry
          </p>
        </div>

        {/* File Upload */}
        <div>
          <label className="block text-xs sm:text-sm font-black text-slate-900 mb-3 uppercase tracking-widest">Upload Document (PDF/Image)</label>
          <div className="border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-2xl p-6 sm:p-8 text-center transition-colors cursor-pointer group">
            <input
              type="file"
              onChange={handleFileChange}
              accept=".pdf,.jpg,.jpeg,.png"
              className="hidden"
              id="file-input"
            />
            <label htmlFor="file-input" className="cursor-pointer flex flex-col items-center">
              <div className="w-12 h-12 sm:w-14 sm:h-14 bg-indigo-50 rounded-2xl flex items-center justify-center mb-3 group-hover:bg-indigo-100 transition-colors">
                <Upload className="w-6 h-6 sm:w-7 sm:h-7 text-indigo-600" />
              </div>
              <p className="text-xs sm:text-sm text-slate-700 font-bold">
                {file ? file.name : 'Click to upload or drag and drop'}
              </p>
              <p className="text-[11px] sm:text-xs text-slate-500 font-medium mt-2 sm:mt-3">PDF, JPG, PNG up to 10MB</p>
            </label>
          </div>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="w-full px-6 py-3 sm:py-4 bg-slate-950 hover:bg-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-black text-xs sm:text-sm rounded-2xl shadow-lg shadow-slate-200 transition-all duration-300 flex items-center justify-center gap-2 mt-8"
        >
          {loading ? (
            <>
              <Loader className="w-4 h-4 animate-spin" />
              <span>Uploading...</span>
            </>
          ) : (
            <>
              <Upload className="w-4 h-4" />
              <span>Add Document</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
