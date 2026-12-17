import React, { useState, useRef } from 'react';
import { Camera, CheckCircle2, User, Mail, Briefcase, Shield, Save, AlertCircle, Trash2 } from 'lucide-react';

export default function Profile({ user, onProfileUpdated }) {
  const [name, setName] = useState(user?.name || 'Muhammad Nabil');
  const [email, setEmail] = useState(user?.email || 'bil@gmail.com');
  const [role, setRole] = useState(user?.role || 'Business Owner');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || null);
  const [loading, setLoading] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  const fileInputRef = useRef(null);

  const initials = name
    ? name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : 'MN';

  const handlePhotoSelect = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setMessage({ text: 'Please select a valid image file (PNG, JPG, WEBP, GIF).', type: 'error' });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage({ text: 'Profile photo must be smaller than 5MB.', type: 'error' });
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      setUploadingPhoto(true);
      setMessage({ text: '', type: '' });
      try {
        const token = localStorage.getItem('retainly_token');
        const res = await fetch('/api/auth/profile/avatar', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ imageData: reader.result })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to upload profile photo');

        setAvatarUrl(data.user.avatar_url);
        if (data.token) localStorage.setItem('retainly_token', data.token);
        if (onProfileUpdated) onProfileUpdated(data.user);
        setMessage({ text: 'Profile photo updated and previous photo removed!', type: 'success' });
      } catch (err) {
        setMessage({ text: err.message, type: 'error' });
      } finally {
        setUploadingPhoto(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = async () => {
    setUploadingPhoto(true);
    setMessage({ text: '', type: '' });
    try {
      const token = localStorage.getItem('retainly_token');
      const res = await fetch('/api/auth/profile/avatar', {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to remove photo');

      setAvatarUrl(null);
      if (onProfileUpdated) onProfileUpdated(data.user);
      setMessage({ text: 'Profile photo removed.', type: 'success' });
    } catch (err) {
      setMessage({ text: err.message, type: 'error' });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ text: '', type: '' });

    try {
      const token = localStorage.getItem('retainly_token');
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name, email, role })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update profile');
      }

      if (data.token) localStorage.setItem('retainly_token', data.token);
      setMessage({ text: 'Profile updated successfully!', type: 'success' });
      if (onProfileUpdated) {
        onProfileUpdated(data.user);
      }
    } catch (err) {
      setMessage({ text: err.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Top Banner Message */}
      {message.text && (
        <div className={`p-4 rounded-xl flex items-center space-x-3 transition-all ${
          message.type === 'success' 
            ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' 
            : 'bg-rose-50 border border-rose-200 text-rose-800'
        }`}>
          {message.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          )}
          <span className="text-sm font-medium">{message.text}</span>
        </div>
      )}

      {/* Main Profile Layout Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
        <div className="mb-6 pb-4 border-b border-slate-100">
          <h2 className="text-xl font-bold text-slate-900">User Account & Profile</h2>
          <p className="text-xs text-slate-500 mt-0.5">Manage your profile photo, account details, and role</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT SIDE: Profile Photo Avatar + Upload / Remove */}
          <div className="lg:col-span-4 flex flex-col items-center justify-center p-6 bg-slate-50/70 rounded-2xl border border-slate-200/80">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoSelect}
              className="hidden"
            />

            <div 
              onClick={() => !uploadingPhoto && fileInputRef.current?.click()}
              className="relative group cursor-pointer mb-4"
              title="Click to upload a new profile photo"
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={name}
                  className="w-36 h-36 rounded-full object-cover shadow-lg border-4 border-white ring-4 ring-blue-100 transition-transform group-hover:scale-[1.02]"
                />
              ) : (
                <div className="w-36 h-36 rounded-full bg-[#2541B2] text-white flex items-center justify-center text-4xl font-extrabold shadow-lg tracking-wider border-4 border-white ring-4 ring-blue-100 transition-transform group-hover:scale-[1.02]">
                  {initials}
                </div>
              )}

              {/* Camera icon overlay */}
              <div 
                className="absolute bottom-1 right-1 w-10 h-10 rounded-full bg-[#1E243B] text-white flex items-center justify-center shadow-md border-2 border-white hover:bg-blue-600 transition-colors"
                title="Change Profile Photo"
              >
                {uploadingPhoto ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Camera className="w-5 h-5 text-slate-100" />
                )}
              </div>
            </div>

            <div className="flex items-center space-x-2 mb-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingPhoto}
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-blue-400 text-xs font-semibold text-slate-700 hover:text-blue-600 transition shadow-xs"
              >
                {avatarUrl ? 'Replace Photo' : 'Upload Photo'}
              </button>
              {avatarUrl && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  disabled={uploadingPhoto}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-rose-200 hover:bg-rose-50 text-xs font-semibold text-rose-600 transition flex items-center gap-1"
                  title="Remove Photo"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>

            <h3 className="text-base font-bold text-slate-900 mt-1">{name}</h3>
            <p className="text-xs text-blue-600 font-medium">{role}</p>
            <p className="text-xs text-slate-500 mt-0.5">{email}</p>
          </div>

          {/* RIGHT SIDE (slate-blue container #3B4468): Input fields and Update Profile */}
          <div 
            className="lg:col-span-8 rounded-2xl p-7 text-white shadow-lg relative"
            style={{ backgroundColor: '#3B4468' }}
          >
            <div className="flex items-center space-x-2 pb-4 mb-6 border-b border-slate-400/30">
              <Shield className="w-5 h-5 text-blue-300" />
              <h3 className="text-base font-semibold text-white">Account Details</h3>
            </div>

            <form onSubmit={handleUpdate} className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-2 uppercase tracking-wider flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-blue-300" />
                  <span>Full Name</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full bg-[#272E49] border border-[#4E5A85] text-white rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 transition placeholder-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-2 uppercase tracking-wider flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-blue-300" />
                  <span>Email</span>
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full bg-[#272E49] border border-[#4E5A85] text-white rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 transition placeholder-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-2 uppercase tracking-wider flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-blue-300" />
                  <span>Role</span>
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full bg-[#272E49] border border-[#4E5A85] text-white rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 transition"
                >
                  <option value="Business Owner">Business Owner</option>
                  <option value="Marketing Strategist">Marketing Strategist</option>
                  <option value="Product Manager">Product Manager</option>
                  <option value="Chief Revenue Officer">Chief Revenue Officer</option>
                </select>
              </div>

              <div className="pt-6 flex justify-end">
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 rounded-lg text-white font-medium text-sm shadow-md hover:brightness-110 active:scale-95 transition-all duration-150 flex items-center space-x-2 disabled:opacity-60"
                  style={{ backgroundColor: '#2541B2' }}
                >
                  {loading ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Update Profile</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
