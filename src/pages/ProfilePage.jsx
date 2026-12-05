import { BadgeCheck, CalendarDays, Camera, GraduationCap, LoaderCircle, Pencil, Save, UserRound, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import PageHeader from '../components/PageHeader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';

const profileFields = [
  { key: 'firstName', label: 'First Name', required: true, maxLength: 100 },
  { key: 'lastName', label: 'Last Name', maxLength: 100 },
  { key: 'email', label: 'Email', type: 'email', required: true, maxLength: 150 },
  { key: 'studentId', label: 'Student ID', maxLength: 50 },
  { key: 'universityName', label: 'University', maxLength: 200 },
  { key: 'faculty', label: 'Faculty', maxLength: 150 },
  { key: 'department', label: 'Department', maxLength: 150 },
  { key: 'academicYear', label: 'Academic Year', maxLength: 50 },
  { key: 'groupName', label: 'Group', maxLength: 100 },
];

function getImageUrl(path) {
  if (!path) return '';
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
  return new URL(path, apiUrl).href;
}

function formatDate(value) {
  if (!value) return 'Maglumat ýok';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Maglumat ýok';
  return new Intl.DateTimeFormat('tk-TM', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

export default function ProfilePage() {
  const { updateUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({});
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [pictureFile, setPictureFile] = useState(null);
  const [picturePreview, setPicturePreview] = useState('');
  const picturePreviewUrl = useRef('');

  useEffect(() => {
    let active = true;
    api.get('/profile')
      .then(({ data }) => {
        if (!active) return;
        setProfile(data.profile);
        setForm(data.profile);
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || 'Profil maglumatlary ýüklenmedi.');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => () => {
    if (picturePreviewUrl.current) URL.revokeObjectURL(picturePreviewUrl.current);
  }, []);

  const clearPictureSelection = () => {
    if (picturePreviewUrl.current) {
      URL.revokeObjectURL(picturePreviewUrl.current);
      picturePreviewUrl.current = '';
    }
    setPicturePreview('');
    setPictureFile(null);
  };

  const beginEditing = () => {
    setForm(profile);
    clearPictureSelection();
    setError('');
    setSuccess('');
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setForm(profile);
    clearPictureSelection();
    setError('');
    setIsEditing(false);
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    setError('');
    setSuccess('');

    try {
      const { data } = await api.put('/profile', Object.fromEntries(
        profileFields.map(({ key }) => [key, form[key] || ''])
      ));
      let updatedProfile = data.profile;
      let pictureUploadError = '';

      if (pictureFile) {
        const upload = new FormData();
        upload.append('profilePicture', pictureFile);
        try {
          const pictureResponse = await api.post('/profile/picture', upload, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
          updatedProfile = {
            ...updatedProfile,
            profilePicture: pictureResponse.data.profilePicture,
          };
        } catch (uploadError) {
          pictureUploadError = uploadError.response?.data?.message
            ? `Maglumatlar saklandy, ýöne surat ýüklenmedi: ${uploadError.response.data.message}`
            : 'Maglumatlar saklandy, ýöne surat ýüklenmedi.';
        }
      }

      setProfile(updatedProfile);
      setForm(updatedProfile);
      updateUser({ name: updatedProfile.name, email: updatedProfile.email });
      if (pictureUploadError) {
        setError(pictureUploadError);
        setSuccess('');
      } else {
        clearPictureSelection();
        setIsEditing(false);
        setSuccess('Profile changes saved successfully.');
      }
    } catch (saveError) {
      setError(saveError.response?.data?.message || 'Profil maglumatlary saklanyp bilinmedi.');
    } finally {
      setIsSaving(false);
    }
  };

  const avatarUrl = getImageUrl(picturePreview || profile?.profilePicture);
  const initials = `${profile?.firstName?.[0] || ''}${profile?.lastName?.[0] || ''}`.toUpperCase();

  return (
    <div>
      <PageHeader
        title="Meniň profilim"
        description="Şahsy we okuw maglumatlaryňyzy görüň hem-de täzeläň."
      />

      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          {success}
        </p>
      )}

      {isLoading ? (
        <div className="flex min-h-64 items-center justify-center gap-2 text-slate-300">
          <LoaderCircle className="animate-spin" size={20} />
          Profil ýüklenýär...
        </div>
      ) : profile ? (
        <form onSubmit={saveProfile} className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/80 shadow-glow">
          <div className="flex flex-col gap-5 border-b border-slate-800 p-5 sm:flex-row sm:items-center sm:justify-between md:p-7">
            <div className="flex items-center gap-4">
              <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-cyan-400/30 bg-gradient-to-br from-cyan-500/20 to-blue-600/20 text-2xl font-semibold text-cyan-200">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Profil suraty" className="h-full w-full object-cover" />
                ) : initials ? initials : <UserRound size={32} />}
              </div>
              <div>
                <h2 className="text-xl font-semibold text-white">
                  {profile.name || 'Talybyň ady görkezilmedi'}
                </h2>
                <p className="mt-1 break-all text-sm text-slate-400">{profile.email}</p>
                {isEditing && (
                  <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-200 transition hover:border-cyan-400 hover:text-cyan-200">
                    <Camera size={14} />
                    Surat saýlaň
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={(event) => {
                        const selected = event.target.files?.[0];
                        if (!selected) return;
                        if (selected.size > 3 * 1024 * 1024) {
                          setError('Surat 3 MB-dan uly bolmaly däl.');
                          clearPictureSelection();
                          event.target.value = '';
                          return;
                        }
                        if (picturePreviewUrl.current) {
                          URL.revokeObjectURL(picturePreviewUrl.current);
                        }
                        picturePreviewUrl.current = URL.createObjectURL(selected);
                        setPicturePreview(picturePreviewUrl.current);
                        setError('');
                        setPictureFile(selected);
                      }}
                    />
                  </label>
                )}
              </div>
            </div>

            {!isEditing ? (
              <button
                type="button"
                onClick={beginEditing}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:from-cyan-300 hover:to-blue-400"
              >
                <Pencil size={16} />
                Edit Profile
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={cancelEditing}
                  disabled={isSaving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm text-slate-200 transition hover:border-slate-500 disabled:opacity-50"
                >
                  <X size={16} />
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:from-cyan-300 hover:to-blue-400 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSaving ? <LoaderCircle size={16} className="animate-spin" /> : <Save size={16} />}
                  Save Changes
                </button>
              </div>
            )}
          </div>

          <div className="grid gap-4 p-5 sm:grid-cols-2 md:gap-5 md:p-7">
            {profileFields.map(({ key, label, type, required, maxLength }) => (
              <label key={key} className="block">
                <span className="mb-2 block text-sm text-slate-400">{label}</span>
                {isEditing ? (
                  <input
                    type={type || 'text'}
                    value={form[key] || ''}
                    required={required}
                    maxLength={maxLength}
                    disabled={isSaving}
                    onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none transition focus:border-cyan-500"
                  />
                ) : (
                  <p className="min-h-11 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2.5 text-sm text-slate-200">
                    {profile[key] || 'Maglumat girizilmedi'}
                  </p>
                )}
              </label>
            ))}

            <div>
              <span className="mb-2 block text-sm text-slate-400">Hasap döredilen senesi</span>
              <p className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2.5 text-sm text-slate-200">
                <CalendarDays size={16} className="text-cyan-300" />
                {formatDate(profile.createdAt)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 border-t border-slate-800 px-5 py-4 text-xs text-slate-500 md:px-7">
            <GraduationCap size={16} className="text-cyan-300" />
            Profil maglumatlary diňe siziň hasabyňyza degişli.
            <BadgeCheck size={15} className="ml-auto text-emerald-400" />
          </div>
        </form>
      ) : (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 text-center text-slate-300">
          Profil maglumatlary görkezilip bilinmedi. Sahypany täzeläp täzeden synanyşyň.
        </div>
      )}
    </div>
  );
}
