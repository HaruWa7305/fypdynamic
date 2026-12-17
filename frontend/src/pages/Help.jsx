import React, { useState, useEffect } from 'react';
import {
  HelpCircle,
  Send,
  Search,
  MessageSquare,
  CheckCircle2,
  Clock,
  Trash2,
  BookOpen,
  Sparkles
} from 'lucide-react';

export default function Help() {
  const [question, setQuestion] = useState('');
  const [category, setCategory] = useState('General');
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [inquiries, setInquiries] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [faqSearch, setFaqSearch] = useState('');
  const [statusNotice, setStatusNotice] = useState('');

  const quickPrompts = [
    { label: 'Different MySQL columns?', category: 'Database & CSV', text: 'My database has different column names. How do I connect it?' },
    { label: 'How Auto-Apply & Cap work?', category: 'Pricing & Auto-Apply', text: 'How does Auto-Apply work with the discount cap and audit reports?' },
    { label: 'Engagement Score formula?', category: 'Segmentation & Scoring', text: 'How does Retainly calculate the Engagement Score?' },
    { label: 'How to upload CSV?', category: 'Database & CSV', text: 'How do I upload a CSV spreadsheet into Retainly?' }
  ];

  const loadHelpData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('retainly_token');
      const res = await fetch('/api/help/inquiries', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setInquiries(data.inquiries || []);
      setFaqs(data.faqs || []);
    } catch (err) {
      console.error('Failed to load help center:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHelpData();
  }, []);

  const submitQuestion = async (qText, qCat) => {
    const clean = String(qText || '').trim();
    if (!clean) return;
    setSubmitting(true);
    setStatusNotice('');
    try {
      const token = localStorage.getItem('retainly_token');
      const res = await fetch('/api/help/ask', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ question: clean, category: qCat })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit question');

      setInquiries(prev => [data.inquiry, ...prev]);
      setQuestion('');
      setStatusNotice('Answer posted below and saved in your Q&A history.');
      setTimeout(() => setStatusNotice(''), 4000);
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    submitQuestion(question, category);
  };

  const handleDeleteInquiry = async (id) => {
    try {
      const token = localStorage.getItem('retainly_token');
      await fetch(`/api/help/inquiries/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setInquiries(prev => prev.filter(i => i.inquiry_id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const filteredFaqs = faqs.filter(f => {
    if (!faqSearch.trim()) return true;
    const term = faqSearch.toLowerCase();
    return (
      f.question.toLowerCase().includes(term) ||
      f.answer.toLowerCase().includes(term) ||
      f.category.toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-6">
      {/* Top Intro Banner */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-blue-600" />
            <span>Help Center &amp; Client Q&amp;A</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Ask questions about connecting databases, segmentation rules, auto-apply guardrails, and reports
          </p>
        </div>
        <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg font-medium">
          Instant Guidance • History Saved (GMT+8)
        </div>
      </div>

      {statusNotice && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center space-x-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <span>{statusNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Ask a Question + Q&A History */}
        <div className="lg:col-span-7 space-y-6">
          {/* Ask Question Form */}
          <form onSubmit={handleFormSubmit} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-blue-600" />
                <span>Ask a Question</span>
              </h3>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-500"
              >
                <option value="General">General Question</option>
                <option value="Database & CSV">Database &amp; CSV</option>
                <option value="Segmentation & Scoring">Segmentation &amp; Scoring</option>
                <option value="Pricing & Auto-Apply">Pricing &amp; Auto-Apply</option>
                <option value="Reports & Settings">Reports &amp; Settings</option>
              </select>
            </div>

            <textarea
              rows={3}
              required
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Type your question here... e.g. How does Auto-Apply decide which discounts to apply automatically?"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition"
            />

            {/* Quick Question Chips */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-slate-500 block">Quick Questions:</span>
              <div className="flex flex-wrap gap-2">
                {quickPrompts.map((qp, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      setCategory(qp.category);
                      setQuestion(qp.text);
                      submitQuestion(qp.text, qp.category);
                    }}
                    className="px-2.5 py-1 rounded-full bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-semibold transition flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>{qp.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={submitting || !question.trim()}
                className="px-5 py-2.5 rounded-lg text-white font-semibold text-xs shadow-md hover:brightness-110 transition flex items-center space-x-2 disabled:opacity-50"
                style={{ backgroundColor: '#2541B2' }}
              >
                {submitting ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Ask Question</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Q&A History */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Your Asked Questions &amp; Answers</h3>

            {loading ? (
              <div className="py-8 text-center text-xs text-slate-400">Loading Q&amp;A history...</div>
            ) : inquiries.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-100">
                No questions asked yet. Use the form above or click a Quick Question to get instant answers.
              </div>
            ) : (
              <div className="space-y-4">
                {inquiries.map((inq) => (
                  <div key={inq.inquiry_id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                          {inq.category}
                        </span>
                        <span className="text-[11px] text-slate-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {inq.created_at} (GMT+8)
                        </span>
                      </div>
                      <button
                        onClick={() => handleDeleteInquiry(inq.inquiry_id)}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded transition"
                        title="Remove from history"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p className="text-xs font-bold text-slate-900">Q: {inq.question}</p>

                    <div className="p-3 bg-white rounded-lg border border-slate-200 text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                      {inq.answer}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Searchable FAQ & User Guide */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-blue-600" />
              <span>Frequently Asked Questions</span>
            </h3>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={faqSearch}
              onChange={(e) => setFaqSearch(e.target.value)}
              placeholder="Search help topics..."
              className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="space-y-3 max-h-[650px] overflow-y-auto pr-1">
            {filteredFaqs.map((faq) => (
              <div key={faq.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                  {faq.category}
                </span>
                <h4 className="text-xs font-bold text-slate-900">{faq.question}</h4>
                <p className="text-[11px] text-slate-600 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
            {filteredFaqs.length === 0 && (
              <div className="py-6 text-center text-xs text-slate-400">
                No matching FAQ topics. Try asking your question on the left!
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
