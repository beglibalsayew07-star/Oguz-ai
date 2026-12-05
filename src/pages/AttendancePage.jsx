import {
  CalendarDays,
  Check,
  Clock3,
  LoaderCircle,
  Search,
  UserRound,
  UsersRound,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import PageHeader from '../components/PageHeader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';

const statusLabels = {
  present: 'Geldi',
  absent: 'Gelmedi',
  late: 'Giç geldi',
};

function getTodayDate() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function formatDate(value) {
  if (!value) return 'Sene görkezilmedi';
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return 'Sene görkezilmedi';
  return new Intl.DateTimeFormat('tk-TM', { year: 'numeric', month: 'long', day: 'numeric' }).format(date);
}

function StudentHistory({ student, onClose }) {
  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get(`/attendance/students/${student.id}/history`)
      .then(({ data }) => {
        if (active) setHistory(data.history || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Gatnaşyk taryhy ýüklenmedi.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [student.id]);

  return (
    <div className="feature-modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="feature-modal" role="dialog" aria-modal="true" aria-labelledby="attendance-history-title">
        <div className="feature-modal-header">
          <div>
            <p className="feature-modal-eyebrow">Talyp maglumatlary</p>
            <h2 id="attendance-history-title">{student.name}</h2>
            <p>{student.studentId || 'Talyp ID-si ýok'}{student.group ? ` · ${student.group}` : ''}</p>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Ýap">
            <X size={18} />
          </button>
        </div>
        <div className="feature-modal-content">
          {isLoading ? (
            <div className="feature-loading"><LoaderCircle size={18} className="animate-spin" /> Taryh ýüklenýär...</div>
          ) : error ? (
            <p role="alert" className="feature-error">{error}</p>
          ) : history.length ? (
            <ul className="feature-history-list">
              {history.map((item) => (
                <li key={item.id}>
                  <span className="feature-history-date">{formatDate(item.date)}</span>
                  <span className="feature-history-course">{item.courseTitle}{item.courseCode ? ` · ${item.courseCode}` : ''}</span>
                  <span className={`feature-status feature-status-${item.status}`}>{statusLabels[item.status]}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="feature-empty"><CalendarDays size={23} /><p>Gatnaşyk taryhy ýok.</p></div>
          )}
        </div>
      </section>
    </div>
  );
}

export default function AttendancePage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState('');
  const [date, setDate] = useState(getTodayDate);
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [isLoadingCourses, setIsLoadingCourses] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [canRecord, setCanRecord] = useState(user?.role === 'SUPER_ADMIN');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [historyStudent, setHistoryStudent] = useState(null);

  useEffect(() => {
    let active = true;
    api.get('/attendance/courses')
      .then(({ data }) => {
        if (!active) return;
        const availableCourses = data.courses || [];
        setCourses(availableCourses);
        setCourseId(availableCourses[0] ? String(availableCourses[0].id) : '');
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Dersleriň sanawy ýüklenmedi.');
      })
      .finally(() => {
        if (active) setIsLoadingCourses(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!courseId || !date) {
      setStudents([]);
      return undefined;
    }

    let active = true;
    setIsLoading(true);
    setError('');
    api.get('/attendance', { params: { courseId, date } })
      .then(({ data }) => {
        if (!active) return;
        setStudents(data.students || []);
        setCanRecord(Boolean(data.canRecord));
      })
      .catch((requestError) => {
        if (active) {
          setStudents([]);
          setError(requestError.response?.data?.message || 'Gatnaşyk maglumatlary ýüklenmedi.');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [courseId, date]);

  const visibleStudents = useMemo(() => {
    const normalized = search.trim().toLocaleLowerCase();
    if (!normalized) return students;
    return students.filter((student) => [
      student.name,
      student.studentId,
      student.faculty,
      student.department,
      student.group,
    ].some((value) => value?.toLocaleLowerCase().includes(normalized)));
  }, [search, students]);

  const statistics = useMemo(() => students.reduce((counts, student) => {
    counts.totalStudents += 1;
    if (student.status) counts[student.status] += 1;
    return counts;
  }, { totalStudents: 0, present: 0, absent: 0, late: 0 }), [students]);

  const setStudentStatus = (studentId, status) => {
    setStudents((current) => current.map((student) => (
      student.id === studentId ? { ...student, status } : student
    )));
    setNotice('');
  };

  const saveAttendance = async () => {
    const records = students.filter((student) => student.status)
      .map((student) => ({ studentId: student.id, status: student.status }));
    if (!records.length) {
      setError('Ýatda saklamak üçin talyplaryň gatnaşyk ýagdaýyny belläň.');
      return;
    }

    setIsSaving(true);
    setError('');
    setNotice('');
    try {
      const { data } = await api.post('/attendance', { courseId, date, records });
      setNotice(`${data.saved} talybyň gatnaşygy ýatda saklandy.`);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Gatnaşyk ýatda saklanyp bilinmedi.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="attendance-page space-y-6">
      <PageHeader
        title="Gatnaşyk"
        description="Dersler boýunça talyplaryň gatnaşygyny görüň we gündelik bellige alyň."
      />

      {error && <p role="alert" className="feature-error mb-4">{error}</p>}
      {notice && <p role="status" className="feature-notice mb-4">{notice}</p>}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Gatnaşyk statistikasy">
        {[
          { label: 'Talyplar', value: statistics.totalStudents, icon: UsersRound, tone: 'blue' },
          { label: 'Geldi', value: statistics.present, icon: Check, tone: 'green' },
          { label: 'Gelmedi', value: statistics.absent, icon: X, tone: 'red' },
          { label: 'Giç geldi', value: statistics.late, icon: Clock3, tone: 'amber' },
        ].map(({ label, value, icon: Icon, tone }) => (
          <article key={label} className="feature-stat-card">
            <span className={`feature-stat-icon feature-stat-${tone}`}><Icon size={18} /></span>
            <div><p>{label}</p><strong>{value}</strong></div>
          </article>
        ))}
      </section>

      <section className="feature-panel">
        <div className="feature-toolbar">
          <div>
            <h2>{canRecord ? 'Gatnaşygy bellige almak' : 'Gatnaşyk ýazgylary'}</h2>
            <p>{canRecord ? 'Dersi we senäni saýlap talyplaryň ýagdaýyny belläň.' : 'Şahsy gatnaşyk ýazgylaryňyz.'}</p>
          </div>
          <div className="feature-filters">
            <label>
              <span className="sr-only">Ders</span>
              <select value={courseId} onChange={(event) => setCourseId(event.target.value)} disabled={isLoadingCourses || !courses.length}>
                {!courses.length && <option value="">Işjeň ders ýok</option>}
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>{course.title}{course.code ? ` · ${course.code}` : ''}</option>
                ))}
              </select>
            </label>
            <label className="feature-date-filter">
              <CalendarDays size={16} />
              <span className="sr-only">Sene</span>
              <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            </label>
            <label className="feature-search">
              <Search size={16} />
              <span className="sr-only">Talyp gözle</span>
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Talyp gözle..." />
            </label>
            {!canRecord && (
              <button
                type="button"
                className="feature-history-button"
                onClick={() => setHistoryStudent({ id: user.id, name: user.name, studentId: null, group: null })}
              >
                Öz taryhym
              </button>
            )}
          </div>
        </div>

        {isLoadingCourses || isLoading ? (
          <div className="feature-loading"><LoaderCircle size={19} className="animate-spin" /> Gatnaşyk maglumatlary ýüklenýär...</div>
        ) : !courses.length ? (
          <div className="feature-empty"><CalendarDays size={24} /><p>Gatnaşyk üçin işjeň ders tapylmady.</p></div>
        ) : visibleStudents.length ? (
          <>
            <div className="feature-student-list">
              {visibleStudents.map((student) => (
                <article key={student.id} className="feature-student-row">
                  <div className="feature-student-avatar">{student.name?.trim()?.[0]?.toLocaleUpperCase() || <UserRound size={17} />}</div>
                  <div className="feature-student-details">
                    <strong>{student.name}</strong>
                    <span>{[
                      student.studentId && `ID: ${student.studentId}`,
                      student.group,
                      student.department || student.faculty,
                    ].filter(Boolean).join(' · ') || 'Talyp maglumatlary'}</span>
                  </div>
                  {canRecord ? (
                    <label className="feature-status-select">
                      <span className="sr-only">{student.name} üçin gatnaşyk ýagdaýy</span>
                      <select value={student.status || ''} onChange={(event) => setStudentStatus(student.id, event.target.value || null)}>
                        <option value="">Ýagdaý saýlaň</option>
                        <option value="present">Geldi</option>
                        <option value="absent">Gelmedi</option>
                        <option value="late">Giç geldi</option>
                      </select>
                    </label>
                  ) : (
                    <span className={student.status ? `feature-status feature-status-${student.status}` : 'feature-status feature-status-empty'}>
                      {student.status ? statusLabels[student.status] : 'Bellik ýok'}
                    </span>
                  )}
                  <button type="button" className="feature-history-button" onClick={() => setHistoryStudent(student)}>
                    Taryh
                  </button>
                </article>
              ))}
            </div>
            {canRecord && (
              <div className="feature-panel-footer">
                <span>{statistics.totalStudents} talyp · {formatDate(date)}</span>
                <button type="button" className="feature-primary-button" onClick={saveAttendance} disabled={isSaving || !students.some((student) => student.status)}>
                  {isSaving ? <LoaderCircle size={16} className="animate-spin" /> : <Check size={16} />}
                  Gatnaşygy ýatda sakla
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="feature-empty"><UsersRound size={24} /><p>{search ? 'Gözleg boýunça talyp tapylmady.' : canRecord ? 'Talyp sanawynda ýazgy ýok.' : 'Saýlanan ders we senede gatnaşyk ýazgysy ýok.'}</p></div>
        )}
      </section>

      {historyStudent && <StudentHistory student={historyStudent} onClose={() => setHistoryStudent(null)} />}
    </div>
  );
}
