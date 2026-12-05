import {
  BookOpen,
  Download,
  Eye,
  FileText,
  LoaderCircle,
  Pencil,
  Search,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';

const categories = ['Leksiýa', 'Amaly sapak', 'Laboratoriýa', 'Kitap', 'Beýlekiler'];

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Sene görkezilmedi';
  return new Intl.DateTimeFormat('tk-TM', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function formatSize(bytes) {
  if (!Number.isFinite(Number(bytes)) || Number(bytes) < 0) return '';
  const size = Number(bytes);
  if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

async function getApiError(error, fallback) {
  const responseData = error.response?.data;
  if (responseData instanceof Blob) {
    try {
      const parsed = JSON.parse(await responseData.text());
      return parsed.message || fallback;
    } catch {
      return fallback;
    }
  }
  return responseData?.message || fallback;
}

function MaterialEditor({ material, onCancel, onSave }) {
  const [values, setValues] = useState({
    title: material.title || '',
    description: material.description || '',
    subject: material.subject || '',
    category: material.category || '',
    isPublished: Boolean(Number(material.isPublished)),
  });
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setIsSaving(true);
    try {
      await onSave(values);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Material maglumatlaryny ýatda saklamak başartmady.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="material-edit-form">
      <label>
        <span>Materialyň ady</span>
        <input required maxLength={255} value={values.title} onChange={(event) => setValues({ ...values, title: event.target.value })} />
      </label>
      <label>
        <span>Dersi</span>
        <input required maxLength={150} value={values.subject} onChange={(event) => setValues({ ...values, subject: event.target.value })} />
      </label>
      <label>
        <span>Kategoriýa</span>
        <select required value={values.category} onChange={(event) => setValues({ ...values, category: event.target.value })}>
          <option value="">Saýlaň</option>
          {categories.map((category) => <option key={category} value={category}>{category}</option>)}
        </select>
      </label>
      <label className="material-edit-description">
        <span>Düşündiriş</span>
        <textarea maxLength={10000} rows={3} value={values.description} onChange={(event) => setValues({ ...values, description: event.target.value })} />
      </label>
      <label className="material-publish-option">
        <input type="checkbox" checked={values.isPublished} onChange={(event) => setValues({ ...values, isPublished: event.target.checked })} />
        <span>Talyplara çap et</span>
      </label>
      {error && <p role="alert" className="feature-error">{error}</p>}
      <div className="material-edit-actions">
        <button type="button" className="feature-secondary-button" onClick={onCancel} disabled={isSaving}>Ýatyr</button>
        <button type="submit" className="feature-primary-button" disabled={isSaving || !values.title.trim() || !values.subject.trim() || !values.category}>
          {isSaving && <LoaderCircle size={15} className="animate-spin" />} Ýatda sakla
        </button>
      </div>
    </form>
  );
}

export default function StudyMaterialsPage() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const location = useLocation();
  const [query, setQuery] = useState('');
  const [materials, setMaterials] = useState([]);
  const [files, setFiles] = useState([]);
  const [form, setForm] = useState({ title: '', description: '', subject: '', category: '', isPublished: true });
  const [editingId, setEditingId] = useState(null);
  const [downloadDetails, setDownloadDetails] = useState(null);
  const [preview, setPreview] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [busyMaterialId, setBusyMaterialId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadMaterials = useCallback(async () => {
    setIsLoading(true);
    try {
      const { data } = await api.get('/materials');
      setMaterials(data.materials || []);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Okuw materiallary ýüklenmedi.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const initialLoad = window.setTimeout(loadMaterials, 0);
    return () => window.clearTimeout(initialLoad);
  }, [loadMaterials]);

  useEffect(() => () => {
    if (preview?.url) URL.revokeObjectURL(preview.url);
  }, [preview]);

  const filteredMaterials = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    if (!search) return materials;
    return materials.filter((material) => [
      material.title,
      material.description,
      material.subject,
      material.category,
      material.fileName,
    ].some((value) => String(value || '').toLocaleLowerCase().includes(search)));
  }, [materials, query]);

  const upload = async (event) => {
    event.preventDefault();
    if (!files.length) {
      setError('Ýüklemek üçin bir ýa-da birnäçe faýl saýlaň.');
      return;
    }
    const formData = new FormData();
    formData.append('title', form.title.trim());
    formData.append('description', form.description.trim());
    formData.append('subject', form.subject.trim());
    formData.append('category', form.category);
    formData.append('isPublished', String(form.isPublished));
    files.forEach((file) => formData.append('files', file));

    setError('');
    setNotice('');
    setIsUploading(true);
    try {
      const { data } = await api.post('/materials', formData);
      setNotice(data.message || 'Okuw materiallary ýatda saklandy.');
      setForm({ title: '', description: '', subject: '', category: '', isPublished: true });
      setFiles([]);
      event.target.reset();
      await loadMaterials();
    } catch (requestError) {
      setError(await getApiError(requestError, 'Okuw materiallaryny ýüklemek başartmady.'));
    } finally {
      setIsUploading(false);
    }
  };

  const saveMaterial = async (materialId, values) => {
    await api.put(`/materials/${materialId}`, values);
    setEditingId(null);
    await loadMaterials();
  };

  const deleteMaterial = async (material) => {
    if (!window.confirm(`"${material.title}" materialyny pozmalymy?`)) return;
    setError('');
    setBusyMaterialId(material.id);
    try {
      await api.delete(`/materials/${material.id}`);
      setMaterials((current) => current.filter((entry) => entry.id !== material.id));
      setNotice('Material pozuldy.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Materialy pozmak başartmady.');
    } finally {
      setBusyMaterialId(null);
    }
  };

  const fetchMaterialFile = useCallback(async (material, isPreview = false) => {
    setError('');
    setBusyMaterialId(material.id);
    try {
      const { data } = await api.get(`/materials/${material.id}/download`, {
        params: isPreview ? { preview: 'true' } : undefined,
        responseType: 'blob',
      });
      const url = URL.createObjectURL(data);
      if (isPreview) {
        setPreview((current) => {
          if (current?.url) URL.revokeObjectURL(current.url);
          return { material, url };
        });
      } else {
        const link = document.createElement('a');
        link.href = url;
        link.download = material.fileName || material.title;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch (requestError) {
      setError(await getApiError(requestError, 'Material faýlyny açmak ýa-da ýüklemek başartmady.'));
    } finally {
      setBusyMaterialId(null);
    }
  }, []);

  const showDownloadDetails = async (material) => {
    setBusyMaterialId(material.id);
    setError('');
    try {
      const { data } = await api.get(`/materials/${material.id}/downloads`);
      setDownloadDetails({ material, downloads: data.downloads || [] });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Ýükleme taryhy ýüklenmedi.');
    } finally {
      setBusyMaterialId(null);
    }
  };

  useEffect(() => {
    const materialId = new URLSearchParams(location.search).get('open');
    if (!materialId || isLoading) return;
    const material = materials.find((item) => String(item.id) === materialId);
    if (material) {
      const openTimer = window.setTimeout(() => fetchMaterialFile(material, true), 0);
      return () => window.clearTimeout(openTimer);
    }
    return undefined;
  }, [location.search, isLoading, materials, fetchMaterialFile]);

  return (
    <div className="study-materials-page space-y-6">
      <PageHeader
        title="Okuw materiallary"
        description={isSuperAdmin
          ? 'Okuw faýllaryny howpsuz ýükläň, maglumatlaryny dolandyryň we talyplara çap ediň.'
          : 'Talyplar üçin çap edilen okuw faýllaryny gözläň, açyň ýa-da ýükläň.'}
      />

      {error && <p role="alert" className="feature-error">{error}</p>}
      {notice && <p role="status" className="feature-notice">{notice}</p>}

      {isSuperAdmin && (
        <section className="feature-panel">
          <div className="feature-toolbar">
            <div>
              <h2>Okuw materialyny goş</h2>
              <p>PDF, DOC/DOCX, PPT/PPTX, XLS/XLSX, TXT, surat we MP4 faýllaryny saýlaň. Bir gezekde 10-a çenli faýl.</p>
            </div>
          </div>
          <form className="material-upload-form" onSubmit={upload}>
            <label>
              <span>Materialyň ady</span>
              <input required maxLength={255} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Meselem: 1-nji leksiýa" />
            </label>
            <label>
              <span>Dersi</span>
              <input required maxLength={150} value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })} placeholder="Meselem: Matematika" />
            </label>
            <label>
              <span>Kategoriýa</span>
              <select required value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
                <option value="">Saýlaň</option>
                {categories.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
            </label>
            <label className="material-upload-description">
              <span>Düşündiriş</span>
              <textarea rows={3} maxLength={10000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Material barada gysgaça maglumat" />
            </label>
            <label className="material-file-picker">
              <span><Upload size={17} /> Faýllary saýlaň</span>
              <input
                type="file"
                multiple
                required
                accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.jpg,.jpeg,.png,.webp,.mp4"
                onChange={(event) => setFiles(Array.from(event.target.files || []))}
              />
              <small>{files.length ? files.map((file) => `${file.name} (${formatSize(file.size)})`).join(', ') : 'Saýlanan faýllar görünýär; howpsuzlyk serwerde hem barlanýar.'}</small>
            </label>
            <label className="material-publish-option">
              <input type="checkbox" checked={form.isPublished} onChange={(event) => setForm({ ...form, isPublished: event.target.checked })} />
              <span>Ýüklenenden soň ähli talyplara çap et we duýduryş iber</span>
            </label>
            <div className="material-upload-actions">
              <button type="submit" className="feature-primary-button" disabled={isUploading || !files.length}>
                {isUploading ? <LoaderCircle size={16} className="animate-spin" /> : <Upload size={16} />}
                {isUploading ? 'Ýüklenýär...' : form.isPublished ? 'Ýükle we çap et' : 'Garaalama hökmünde ýükle'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="feature-panel">
        <div className="feature-toolbar">
          <div>
            <h2>{isSuperAdmin ? 'Ähli okuw materiallary' : 'Çap edilen okuw materiallary'}</h2>
            <p>{materials.length} material · Diňe rugsat edilen faýllar elýeterlidir</p>
          </div>
          <label className="feature-search">
            <Search size={16} />
            <span className="sr-only">Material gözle</span>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Material gözle..." />
          </label>
        </div>

        {isLoading ? (
          <div className="feature-loading"><LoaderCircle size={19} className="animate-spin" /> Materiallar ýüklenýär...</div>
        ) : filteredMaterials.length ? (
          <div className="material-card-grid">
            {filteredMaterials.map((material) => (
              <article key={material.id} className="material-card">
                <div className="material-card-top">
                  <span className="material-card-icon"><FileText size={20} /></span>
                  <span className={`material-publish-badge${Number(material.isPublished) ? ' is-published' : ''}`}>
                    {Number(material.isPublished) ? 'Çap edildi' : 'Garaalama'}
                  </span>
                </div>

                {editingId === material.id ? (
                  <MaterialEditor
                    material={material}
                    onCancel={() => setEditingId(null)}
                    onSave={(values) => saveMaterial(material.id, values)}
                  />
                ) : (
                  <>
                    <h3>{material.title}</h3>
                    <p className="material-description">{material.description || 'Düşündiriş goşulmady.'}</p>
                    <div className="material-tags">
                      {material.subject && <span>{material.subject}</span>}
                      {material.category && <span>{material.category}</span>}
                      {material.fileType && <span>{material.fileType}</span>}
                    </div>
                    <dl className="material-meta">
                      <div><dt>Faýl</dt><dd title={material.fileName}>{material.fileName}</dd></div>
                      <div><dt>Ýüklenen senesi</dt><dd>{formatDate(material.createdAt)}</dd></div>
                      {Number(material.isPublished) === 1 && (
                        <div><dt>Çap edilen senesi</dt><dd>{formatDate(material.publishedAt)}</dd></div>
                      )}
                      {isSuperAdmin && <div><dt>Ýükleýji</dt><dd>{material.uploaderName || 'Ulanyjy'}</dd></div>}
                    </dl>
                    <div className="material-download-count">
                      <Download size={14} /> {Number(material.downloadCount || 0)} talyp ýükläpdir
                    </div>
                    <div className="material-card-actions">
                      <button type="button" className="feature-secondary-button" onClick={() => fetchMaterialFile(material, true)} disabled={busyMaterialId === material.id}>
                        <Eye size={15} /> Aç
                      </button>
                      <button type="button" className="feature-primary-button" onClick={() => fetchMaterialFile(material)} disabled={busyMaterialId === material.id}>
                        {busyMaterialId === material.id ? <LoaderCircle size={15} className="animate-spin" /> : <Download size={15} />}
                        Ýükle
                      </button>
                      {isSuperAdmin && (
                        <>
                          <button type="button" className="feature-icon-action" onClick={() => setEditingId(material.id)} aria-label="Materialy üýtget" title="Üýtget">
                            <Pencil size={15} />
                          </button>
                          <button type="button" className="feature-icon-action" onClick={() => showDownloadDetails(material)} aria-label="Ýüklemeleri gör" title="Kim ýükläpdir">
                            <Users size={15} />
                          </button>
                          <button type="button" className="feature-icon-action is-danger" onClick={() => deleteMaterial(material)} disabled={busyMaterialId === material.id} aria-label="Materialy poz" title="Poz">
                            <Trash2 size={15} />
                          </button>
                        </>
                      )}
                    </div>
                  </>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="feature-empty"><BookOpen size={24} /><p>{query ? 'Gözleg ölçeglerine laýyk material tapylmady.' : 'Häzirlikçe okuw materialy çap edilmedi.'}</p></div>
        )}
      </section>

      {preview && (
        <div className="feature-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setPreview(null);
        }}>
          <section className="feature-modal material-preview-modal" role="dialog" aria-modal="true" aria-labelledby="material-preview-title">
            <div className="feature-modal-header">
              <div>
                <p className="feature-modal-eyebrow">Okuw materialy</p>
                <h2 id="material-preview-title">{preview.material.title}</h2>
                <p>{preview.material.fileName}</p>
              </div>
              <button type="button" className="icon-button" onClick={() => setPreview(null)} aria-label="Ýap"><X size={18} /></button>
            </div>
            <div className="material-preview-content">
              {preview.material.mimeType?.startsWith('image/') ? (
                <img src={preview.url} alt={preview.material.title} />
              ) : preview.material.mimeType === 'video/mp4' ? (
                <video src={preview.url} controls />
              ) : preview.material.mimeType === 'application/pdf' || preview.material.mimeType === 'text/plain' ? (
                <iframe src={preview.url} title={preview.material.title} />
              ) : (
                <div className="material-preview-document">
                  <FileText size={36} />
                  <p>Bu resminamany brauzeriňizde açyň ýa-da faýly ýükläň.</p>
                  <a className="feature-secondary-button" href={preview.url} target="_blank" rel="noreferrer">Täze penjirede aç</a>
                  <button type="button" className="feature-primary-button" onClick={() => fetchMaterialFile(preview.material)}>
                    <Download size={15} /> Faýly ýükle
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {downloadDetails && (
        <div className="feature-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setDownloadDetails(null);
        }}>
          <section className="feature-modal material-downloads-modal" role="dialog" aria-modal="true" aria-labelledby="material-downloads-title">
            <div className="feature-modal-header">
              <div>
                <p className="feature-modal-eyebrow">Ýükleme taryhy</p>
                <h2 id="material-downloads-title">{downloadDetails.material.title}</h2>
                <p>{downloadDetails.downloads.length} ýükleme</p>
              </div>
              <button type="button" className="icon-button" onClick={() => setDownloadDetails(null)} aria-label="Ýap"><X size={18} /></button>
            </div>
            <div className="material-download-list">
              {downloadDetails.downloads.length ? downloadDetails.downloads.map((download) => (
                <div key={download.id}>
                  <strong>{download.studentName || 'Talybyň ady görkezilmedi'}</strong>
                  <span>{download.universityStudentId || `ID: ${download.studentId}`}</span>
                  <time>{formatDate(download.downloadedAt)}</time>
                </div>
              )) : <p className="feature-empty">Bu material entek hiç kim tarapyndan ýüklänok.</p>}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
