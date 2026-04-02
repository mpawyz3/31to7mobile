import React, { useState, useMemo, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { useContractorProfileWithCache } from '../hooks/useContractorProfileWithCache';
import { useComplianceDocumentsWithCache } from '../hooks/useComplianceDocumentsWithCache';
import {
  AlertCircle,
  CheckCircle,
  Clock,
  FileText,
  Calendar,
  AlertTriangle,
  Loader,
  Trash2,
  Download,
  Search,
  Plus,
  TrendingUp,
  Bell,
  ChevronDown,
  X,
  Upload,
  ZoomIn,
  ShieldCheck,
  Zap,
  Filter,
  MoreVertical,
  Lock,
  ListTodo
} from 'lucide-react';
import ComplianceDocumentUpload from '../components/ComplianceDocumentUpload';
import PageHeader from '../components/PageHeader';

interface ComplianceDocument {
  id: string;
  reminder_type: string;
  document_name: string;
  expiry_date: string;
  status: string;
  document_url: string;
  created_at: string;
  last_reminder_sent_at: string | null;
}

export default function ComplianceVault() {
  const { user } = useAuth();
  const { contractorId, loading: contractorLoading } = useContractorProfileWithCache(user?.id || null);
  const { documents, loading, error, refetch } = useComplianceDocumentsWithCache(user?.id || null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showUploadForm, setShowUploadForm] = useState(false);

  const handleDelete = async (docId: string) => {
    if (!confirm('Are you sure you want to delete this document?')) return;

    setDeleting(docId);
    try {
      const { error: deleteError } = await supabase
        .from('tax_reminders')
        .delete()
        .eq('id', docId);

      if (deleteError) throw deleteError;

      await refetch();
    } catch (err: any) {
      alert('Failed to delete document: ' + err.message);
    } finally {
      setDeleting(null);
    }
  };

  const getStatusColor = useCallback((status: string) => {
    switch (status) {
      case 'ok':
        return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      case 'warning':
        return 'bg-amber-50 text-amber-600 border-amber-100';
      case 'critical':
        return 'bg-rose-50 text-rose-600 border-rose-100';
      default:
        return 'bg-slate-50 text-slate-600 border-slate-100';
    }
  }, []);

  const getStatusIcon = useCallback((status: string) => {
    switch (status) {
      case 'ok':
        return <CheckCircle className="w-5 h-5 text-emerald-600" />;
      case 'warning':
        return <Clock className="w-5 h-5 text-amber-600" />;
      case 'critical':
        return <AlertCircle className="w-5 h-5 text-rose-600" />;
      default:
        return <FileText className="w-5 h-5 text-slate-400" />;
    }
  }, []);

  const getDaysUntilExpiry = useCallback((expiryDate: string) => {
    const today = new Date();
    const expiry = new Date(expiryDate);
    const daysLeft = Math.floor((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return daysLeft;
  }, []);

  const filteredDocuments = useMemo(() => 
    documents.filter(doc =>
      doc.document_name.toLowerCase().includes(searchQuery.toLowerCase())
    ),
    [documents, searchQuery]
  );

  const criticalAlerts = useMemo(() => 
    documents.filter(d => d.status === 'critical'),
    [documents]
  );

  const bidReadinessPercentage = useMemo(() => 
    Math.min((documents.length / 6) * 100, 100),
    [documents.length]
  );

  // Document Upload view (like the create form in ContractsEnhanced)
  if (showUploadForm && user) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] px-3 py-6 sm:p-6">
        <div className="max-w-4xl mx-auto">
          <button
            onClick={() => setShowUploadForm(false)}
            className="group mb-6 sm:mb-8 flex items-center gap-2 text-slate-500 hover:text-slate-950 font-bold transition-all duration-300 text-sm sm:text-base"
          >
            <div className="w-10 h-10 bg-white rounded-xl shadow-sm border border-slate-200/60 flex items-center justify-center group-hover:bg-slate-50 flex-shrink-0">
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <span>Back to Vault</span>
          </button>
          <div className="bg-white rounded-[2.5rem] border border-slate-200/60 shadow-xl shadow-slate-200/50 overflow-hidden">
            <div className="p-6 sm:p-10 border-b border-slate-100 bg-slate-50/30">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-indigo-50 rounded-2xl flex items-center justify-center border border-indigo-100 flex-shrink-0">
                  <Upload className="w-5 h-5 sm:w-6 sm:h-6 text-indigo-600" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-xl sm:text-2xl font-black text-slate-950 tracking-tight">Upload Document</h2>
                  <p className="text-slate-500 text-xs sm:text-sm font-medium">Add a new compliance record</p>
                </div>
              </div>
            </div>
            <div className="p-6 sm:p-10">
              <ComplianceDocumentUpload
                contractorId={user.id}
                onSuccess={() => {
                  setShowUploadForm(false);
                  refetch();
                }}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] px-3 py-6 sm:p-8 lg:p-12">
      <div className="max-w-7xl mx-auto">
        <PageHeader
          icon={ShieldCheck}
          subtitle="Secure Compliance"
          title={<>Compliance <span className="text-indigo-600">Vault</span></>}
          description="Manage all your business documents and compliance requirements. Track them to renew before expiry."
        >
          <button
            type="button"
            onClick={() => setShowUploadForm(true)}
            className="group relative flex w-full min-h-[52px] items-center justify-center gap-3 overflow-hidden rounded-[1.5rem] bg-slate-950 px-6 py-4 text-sm font-black text-white shadow-2xl shadow-slate-200 transition-all duration-500 hover:bg-indigo-600 sm:w-auto sm:px-10 sm:py-5"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-indigo-600/0 via-white/10 to-indigo-600/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000"></div>
            <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform duration-500" />
            <span>Add New Document</span>
          </button>
        </PageHeader>

        {error && (
          <div className="mb-8 p-5 sm:p-6 bg-rose-50 border border-rose-100 rounded-[2rem] flex items-start sm:items-center gap-3 sm:gap-4">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-rose-100 rounded-2xl flex items-center justify-center flex-shrink-0">
              <AlertCircle className="w-5 h-5 sm:w-6 sm:h-6 text-rose-600" />
            </div>
            <p className="text-xs sm:text-base text-rose-900 font-bold break-words">{error}</p>
          </div>
        )}

        {/* Alerts Section - Elegant Integration */}
        {criticalAlerts.length > 0 && (
          <div className="mb-8 sm:mb-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {criticalAlerts.slice(0, 3).map((alert, idx) => {
              const daysLeft = getDaysUntilExpiry(alert.expiry_date);
              return (
                <div
                  key={idx}
                  className="relative group p-5 sm:p-6 rounded-[2rem] border bg-rose-50/50 border-rose-100 hover:bg-rose-50 transition-all duration-500 overflow-hidden"
                >
                  <div className="flex items-start gap-3 sm:gap-4">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-rose-100 text-rose-600 border border-rose-200 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-sm">
                      <Bell className="w-4 h-4 sm:w-5 sm:h-5 animate-bounce" />
                    </div>
                    <div className="flex-1 space-y-2 min-w-0">
                      <div className="flex justify-between items-start gap-2">
                        <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-slate-400 flex-shrink-0">Critical Alert</span>
                        <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-rose-100 text-rose-700 flex-shrink-0">
                          Immediate
                        </span>
                      </div>
                      <p className="font-black text-slate-900 leading-tight text-sm break-words">
                        {alert.document_name}
                      </p>
                      <p className="text-xs sm:text-sm font-medium text-slate-600">
                        Expires in <span className="text-rose-600 font-bold">{daysLeft} days</span>. Please renew immediately to maintain bid eligibility.
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Bid Readiness Section */}
        <div className="bg-white rounded-[2.5rem] border border-slate-200/60 shadow-xl shadow-slate-200/50 p-6 sm:p-10 mb-8 sm:mb-10 group overflow-hidden relative">
          <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-50/30 rounded-full -mr-48 -mt-48 blur-3xl group-hover:bg-indigo-100/40 transition-colors duration-500"></div>

          <div className="relative">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6 sm:gap-8 mb-6 sm:mb-8">
              <div className="space-y-2 sm:space-y-1">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Bid Readiness Score</span>
                <div className="flex items-baseline gap-1.5 sm:gap-2">
                  <span className="text-4xl sm:text-5xl font-black text-slate-950 leading-none">{bidReadinessPercentage.toFixed(0)}</span>
                  <span className="text-xl sm:text-2xl font-black text-indigo-600">%</span>
                </div>
              </div>
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="text-left sm:text-right">
                  <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-0.5 sm:mb-1">Compliance Documents</p>
                  <p className={`text-sm font-black ${bidReadinessPercentage >= 80 ? 'text-emerald-600' : 'text-amber-600'}`}>
                    {bidReadinessPercentage >= 80 ? 'OPTIMIZED' : 'ATTENTION'}
                  </p>
                </div>
                <div className={`w-12 h-12 ${bidReadinessPercentage >= 80 ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-amber-50 text-amber-600 border-amber-100'} rounded-2xl flex items-center justify-center border transition-all duration-500 flex-shrink-0`}>
                  {bidReadinessPercentage >= 80 ? <Zap className="w-5 h-5" /> : <TrendingUp className="w-5 h-5" />}
                </div>
              </div>
            </div>
            
            <div className="w-full bg-slate-100 rounded-full h-4 sm:h-5 overflow-hidden p-1 sm:p-1.5 shadow-inner">
              <div
                className="bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 h-full rounded-full transition-all duration-1000 ease-out shadow-lg shadow-indigo-200 relative overflow-hidden"
                style={{ width: `${bidReadinessPercentage}%` }}
              >
                <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
              </div>
            </div>
            <p className="mt-4 sm:mt-6 text-xs sm:text-sm text-slate-500 font-medium flex items-center gap-2">
              <Lock className="w-3 h-3 sm:w-4 sm:h-4" /> {documents.length} of 6 essential documents uploaded.
            </p>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="mb-8 sm:mb-10 flex flex-col gap-3 sm:gap-4">
          <div className="relative w-full group">
            <Search className="absolute left-4 sm:left-5 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-5 sm:h-5 text-slate-400 group-focus-within:text-indigo-600 transition-colors" />
            <input
              type="text"
              placeholder="Search documents..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 sm:pl-14 pr-4 sm:pr-6 py-3 sm:py-4 bg-white border border-slate-200/60 rounded-2xl text-sm sm:text-base text-slate-900 placeholder:text-slate-400 font-medium focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all shadow-sm"
            />
          </div>
          <div className="flex gap-2 sm:gap-3">
            <button className="flex-1 px-4 sm:px-6 py-3 sm:py-4 bg-white border border-slate-200/60 rounded-2xl text-slate-600 font-bold text-xs sm:text-sm hover:bg-slate-50 transition-all shadow-sm flex items-center justify-center gap-2">
              <Filter className="w-4 h-4" />
              <span className="hidden sm:inline">Status: All</span>
              <span className="sm:hidden">All</span>
            </button>
            <button className="flex-1 px-4 sm:px-6 py-3 sm:py-4 bg-white border border-slate-200/60 rounded-2xl text-slate-600 font-bold text-xs sm:text-sm hover:bg-slate-50 transition-all shadow-sm flex items-center justify-center gap-2">
              <MoreVertical className="w-4 h-4" />
              <span className="hidden sm:inline">Sort</span>
            </button>
          </div>
        </div>

        {/* Documents Grid */}
        <div className="bg-white rounded-[2.5rem] border border-slate-200/60 shadow-xl shadow-slate-200/50 overflow-hidden mb-10">
          <div className="p-6 sm:p-10 border-b border-slate-100 flex items-start sm:items-center justify-between gap-4">
            <div className="space-y-1 flex-1">
              <h2 className="text-xl sm:text-2xl font-black text-slate-950 tracking-tight">Documents on file</h2>
              <p className="text-slate-500 text-xs sm:text-sm font-medium">Your validated compliance records</p>
            </div>
            <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center border border-slate-100 flex-shrink-0">
              <ListTodo className="w-5 h-5 sm:w-6 sm:h-6 text-slate-400" />
            </div>
          </div>

          <div className="p-6 sm:p-10 bg-slate-50/30">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-12 sm:py-20">
                <Loader className="w-10 h-10 sm:w-12 sm:h-12 text-indigo-600 animate-spin mb-3 sm:mb-4" />
                <p className="text-xs sm:text-base text-slate-500 font-bold">Accessing Secure Vault...</p>
              </div>
            ) : filteredDocuments.length > 0 ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-2 gap-6 sm:gap-8">
                {filteredDocuments.map((doc) => {
                  const daysLeft = getDaysUntilExpiry(doc.expiry_date);
                  const isExpired = daysLeft < 0;
                  const isWarning = daysLeft >= 0 && daysLeft <= 30;
                  const isCritical = daysLeft >= 0 && daysLeft <= 7;

                  return (
                    <div key={doc.id} className="group/doc relative bg-white p-5 sm:p-10 rounded-[2rem] border border-slate-200/60 hover:border-indigo-200 hover:shadow-2xl hover:shadow-indigo-50/50 transition-all duration-500">
                      <div className="flex items-start justify-between gap-4 mb-6 sm:mb-8">
                        <div className="space-y-3 flex-1 min-w-0">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <span className={`text-[10px] sm:text-xs font-black px-3 sm:px-3.5 py-1.5 sm:py-1.5 rounded-full uppercase tracking-tighter border ${getStatusColor(doc.status)}`}>
                              {doc.status.toUpperCase()}
                            </span>
                            <span className="text-[10px] sm:text-xs font-black text-slate-400 bg-slate-50 px-3 sm:px-3.5 py-1.5 sm:py-1.5 rounded-full uppercase tracking-tighter border border-slate-100">
                              Verified
                            </span>
                          </div>
                          <h4 className="text-xl sm:text-2xl font-black text-slate-950 group-hover/doc:text-indigo-600 transition-colors break-words">
                            {doc.document_name}
                          </h4>
                        </div>
                        <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center transition-all duration-500 flex-shrink-0 ${
                          isExpired ? 'bg-rose-50 text-rose-600' :
                          isWarning ? 'bg-amber-50 text-amber-600' :
                          'bg-emerald-50 text-emerald-600'
                        }`}>
                          {getStatusIcon(doc.status)}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 sm:gap-6 mb-6 sm:mb-8">
                        <div className="p-4 sm:p-5 bg-slate-50/50 rounded-2xl border border-slate-100">
                          <span className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 sm:mb-2.5">Uploaded On</span>
                          <span className="text-sm sm:text-base font-black text-slate-900 break-words">
                            {new Date(doc.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </span>
                        </div>
                        <div className="p-4 sm:p-5 bg-slate-50/50 rounded-2xl border border-slate-100">
                          <span className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 sm:mb-2.5">Expiry Date</span>
                          <span className="text-sm sm:text-base font-black text-slate-900 break-words">
                            {new Date(doc.expiry_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </span>
                        </div>
                      </div>

                      <div className={`mb-6 sm:mb-8 p-5 sm:p-7 rounded-[1.5rem] border relative overflow-hidden group/status ${
                        isExpired ? 'bg-rose-50 border-rose-100 text-rose-950' :
                        isWarning ? 'bg-amber-50 border-amber-100 text-amber-950' :
                        'bg-emerald-50 border-emerald-100 text-emerald-950'
                      }`}>
                        <div className="absolute top-0 right-0 p-4 sm:p-5 opacity-10">
                          <ShieldCheck className="w-12 h-12 sm:w-14 sm:h-14" />
                        </div>
                        <p className="text-[10px] sm:text-xs font-black uppercase tracking-widest mb-2.5 sm:mb-3 flex items-center gap-2.5">
                          <Clock className="w-4 h-4 sm:w-5 sm:h-5" /> Timeline Status
                        </p>
                        <p className="text-sm sm:text-base font-bold leading-relaxed">
                          {isExpired ? (
                            '⚠️ DOCUMENT EXPIRED - Bid eligibility suspended.'
                          ) : (
                            `${daysLeft} days remaining until required renewal.`
                          )}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-6 sm:pt-8 border-t border-slate-50 gap-3">
                        <button
                          onClick={() => handleDelete(doc.id)}
                          disabled={deleting === doc.id}
                          className="p-3 sm:p-3 bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200 rounded-xl transition-all duration-300 disabled:opacity-50 flex-shrink-0"
                        >
                          <Trash2 className="w-5 h-5 sm:w-5 sm:h-5" />
                        </button>

                        <div className="flex gap-2 flex-1">
                          {doc.document_url && (
                            <a
                              href={doc.document_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1 px-5 sm:px-6 py-3 sm:py-3 bg-slate-900 hover:bg-indigo-600 text-white rounded-2xl transition-all duration-300 font-bold text-sm sm:text-sm shadow-lg shadow-slate-200 flex items-center justify-center gap-2"
                            >
                              <ZoomIn className="w-4 h-4 sm:w-4 sm:h-4" />
                              <span className="hidden sm:inline">Inspect</span>
                              <span className="sm:hidden">View</span>
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 sm:py-20 bg-white rounded-[2.5rem] border border-dashed border-slate-200">
                <div className="w-14 h-14 sm:w-16 sm:h-16 bg-slate-50 rounded-full flex items-center justify-center mb-3 sm:mb-4">
                  <FileText className="w-7 h-7 sm:w-8 sm:h-8 text-slate-300" />
                </div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 mb-1">Vault is empty</h3>
                <p className="text-xs sm:text-sm text-slate-500 font-medium text-center max-w-xs px-2">Secure your bid eligibility by uploading your first compliance document.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
