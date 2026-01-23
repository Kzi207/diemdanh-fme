
import React, { useState, useEffect, useMemo } from 'react';
import { getCurrentUser, getClasses, getGPASubjects, getStudents, getGrades, updateGPASubject, saveGrade, getGradingPeriods, createGPASubject, deleteGPASubject } from '../services/storage';
import { ClassGroup, Subject, Student, SubjectGrade, GradingPeriod } from '../types';
import { Calculator, BookOpen, GraduationCap, RefreshCw, Calendar, PlusCircle, Trash2, Check, TrendingUp, Award, Book, AlertCircle, Search, ArrowUp, Home } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
    calculateSubjectScore,
    convertScoreToLetter,
    calculateGPA,
    getClassification,
    getClassificationColor,
    validateScore,
    validateWeights
} from '../utils/gpaCalculator';

// --- STYLED COMPONENTS ---

const ExcelNumber = ({
    value, onChange, onBlur, placeholder, className
}: { value: number | string | undefined, onChange: (val: string) => void, onBlur?: () => void, placeholder?: string, className?: string }) => (
    <div className="relative w-full h-full group">
        <input
            type="number"
            min="0" max="10"
            className={`w-full h-full text-center bg-transparent outline-none font-medium text-gray-700 placeholder-gray-300 transition-all focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:text-emerald-700 group-hover:bg-gray-50 ${className}`}
            value={value !== undefined ? value : ''}
            onChange={(e) => onChange(e.target.value)}
            onBlur={onBlur}
            placeholder={placeholder}
        />
    </div>
);

const ExcelText = ({
    value, onChange, onBlur, placeholder, autoFocus
}: { value: string, onChange: (val: string) => void, onBlur?: () => void, placeholder?: string, autoFocus?: boolean }) => (
    <div className="relative w-full h-full px-2 group">
        <input
            type="text"
            className="w-full h-full bg-transparent outline-none font-medium text-gray-700 placeholder-gray-400 transition-all focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:text-emerald-700 group-hover:bg-gray-50"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onBlur={onBlur}
            placeholder={placeholder}
            autoFocus={autoFocus}
        />
    </div>
);

const StatCard = ({ title, value, subtext, icon: Icon, colorClass }: any) => (
    <div className={`relative overflow-hidden rounded-2xl p-6 shadow-sm border border-gray-100 bg-white transition-all hover:shadow-md group`}>
        <div className={`absolute top-0 right-0 p-4 opacity-10 transform group-hover:scale-110 transition-transform ${colorClass}`}>
            <Icon size={64} />
        </div>
        <div className="relative z-10">
            <div className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-2">{title}</div>
            <div className={`text-3xl font-black ${colorClass.replace('text-', 'text-opacity-90 ')}`}>{value}</div>
            {subtext && <div className="text-xs text-gray-400 font-medium mt-1">{subtext}</div>}
        </div>
    </div>
);

const GPAManager: React.FC = () => {
    const navigate = useNavigate();
    const currentUser = getCurrentUser();
    const isAdmin = currentUser?.role === 'admin';
    const isStudent = currentUser?.role === 'student';

    // State
    const [activeTab, setActiveTab] = useState<'config' | 'summary'>('config');
    const [classes, setClasses] = useState<ClassGroup[]>([]);
    const [subjects, setSubjects] = useState<Subject[]>([]);
    const [students, setStudents] = useState<Student[]>([]);
    const [grades, setGrades] = useState<SubjectGrade[]>([]);
    const [periods, setPeriods] = useState<GradingPeriod[]>([]);

    // Selection
    const [selectedClassId, setSelectedClassId] = useState('');
    const [selectedPeriodId, setSelectedPeriodId] = useState('');

    // New Subject State (For Excel-like Add Row)
    const [newRowData, setNewRowData] = useState({ name: '', credits: 2, midW: 40, finalW: 60 });

    const [loading, setLoading] = useState(false);
    const [showBackToTop, setShowBackToTop] = useState(false);

    // Sắp xếp sinh viên theo tên (firstName, lastName)
    const sortedStudents = useMemo(() => {
        return [...students].sort((a, b) => {
            const firstNameCompare = (a.firstName || '').localeCompare(b.firstName || '', 'vi');
            if (firstNameCompare !== 0) return firstNameCompare;
            return (a.lastName || '').localeCompare(b.lastName || '', 'vi');
        });
    }, [students]);

    // Back-to-top scroll listener
    useEffect(() => {
        const handleScroll = () => setShowBackToTop(window.scrollY > 300);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

    useEffect(() => {
        if (!currentUser) {
            navigate('/login');
            return;
        }
        loadInitData();
    }, []);

    useEffect(() => {
        if (isAdmin && activeTab === 'summary' && selectedClassId) {
            loadSummaryData();
        }
        if (activeTab === 'config' && !selectedPeriodId && periods.length > 0) {
            setSelectedPeriodId(periods[periods.length - 1].id);
        }
    }, [activeTab, selectedClassId]);

    const loadInitData = async () => {
        setLoading(true);
        try {
            const [cls, subs, pers] = await Promise.all([getClasses(), getGPASubjects(), getGradingPeriods()]);
            setClasses(cls);
            setSubjects(subs);
            setPeriods(pers);

            if (!selectedPeriodId && pers.length > 0) {
                setSelectedPeriodId(pers[pers.length - 1].id);
            }

            if (isStudent) {
                const myGrades = await getGrades();
                setGrades(myGrades);
                setSelectedClassId(currentUser.classId || '');
            }
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    };

    const loadSummaryData = async () => {
        setLoading(true);
        try {
            const std = await getStudents(selectedClassId);
            setStudents(std);
            const allGrades = await getGrades();
            setGrades(allGrades);
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    };

    // --- LOGIC ---
    const handleQuickAddSubject = async () => {
        if (!selectedClassId || !selectedPeriodId) return alert("Vui lòng chọn Lớp và Học kỳ trước.");
        if (!newRowData.name.trim()) return alert("Vui lòng nhập tên môn học.");
        if (!validateWeights(newRowData.midW, newRowData.finalW)) return alert("Tổng trọng số phải bằng 100%.");

        try {
            const sub: Subject = {
                id: Date.now().toString(),
                name: newRowData.name.trim(),
                classId: selectedClassId,
                semester: selectedPeriodId,
                credits: newRowData.credits,
                midtermWeight: newRowData.midW,
                finalWeight: newRowData.finalW
            };
            await createGPASubject(sub);
            setNewRowData({ name: '', credits: 2, midW: 40, finalW: 60 });
            const newSubs = await getGPASubjects();
            setSubjects(newSubs);
        } catch (e) { alert("Lỗi: " + (e as Error).message); }
    };

    // FIX: Separate local state update from API call to prevent race conditions during delete
    const handleLocalSubjectChange = (id: string, field: keyof Subject, value: any) => {
        setSubjects(prev => prev.map(s => {
            if (s.id !== id) return s;

            // Auto-adjust weights to ensure they sum to 100%
            if (field === 'midtermWeight') {
                const newMidWeight = Math.max(0, Math.min(100, value));
                return { ...s, midtermWeight: newMidWeight, finalWeight: 100 - newMidWeight };
            }
            if (field === 'finalWeight') {
                const newFinalWeight = Math.max(0, Math.min(100, value));
                return { ...s, finalWeight: newFinalWeight, midtermWeight: 100 - newFinalWeight };
            }

            return { ...s, [field]: value };
        }));
    };

    const handleSaveSubject = async (id: string) => {
        const sub = subjects.find(s => s.id === id);
        if (!sub) return;
        try { await updateGPASubject(sub); } catch (e) { console.error("Update failed", e); }
    };

    const handleDeleteSubject = async (e: React.MouseEvent, id: string, name: string) => {
        // Dừng lan truyền sự kiện để tránh xung đột
        e.stopPropagation();
        e.preventDefault();

        // Sử dụng setTimeout để đảm bảo sự kiện click được xử lý sau khi các sự kiện blur/focus khác hoàn tất
        setTimeout(async () => {
            const confirmMsg = `Bạn có chắc muốn xóa môn học: "${name}"?\n\nCẢNH BÁO: Tất cả điểm số của môn này sẽ bị xóa vĩnh viễn.`;
            if (!window.confirm(confirmMsg)) return;

            try {
                // Xóa trên server
                await deleteGPASubject(id);
                // Cập nhật UI ngay lập tức
                setSubjects(prev => prev.filter(s => s.id !== id));
            } catch (e) {
                alert("Lỗi xóa: " + (e as Error).message);
                // Nếu lỗi thì load lại dữ liệu để đồng bộ
                loadInitData();
            }
        }, 50);
    };

    const handleGradeChange = async (studentId: string, subjectId: string, field: 'midtermScore' | 'finalScore', value: string) => {
        const numVal = value === '' ? undefined : validateScore(value);

        const gradeId = `${studentId}_${subjectId}`;
        const currentGrade = grades.find(g => g.id === gradeId) || { id: gradeId, studentId, subjectId };
        const newGrade = { ...currentGrade, [field]: numVal };

        setGrades(prev => {
            const idx = prev.findIndex(g => g.id === gradeId);
            if (idx !== -1) { const clone = [...prev]; clone[idx] = newGrade; return clone; }
            return [...prev, newGrade];
        });
        try { await saveGrade(newGrade); } catch (e) { console.error("Save failed", e); }
    };



    // --- STUDENT VIEW ---
    const renderStudentView = () => {
        let mySubjects = subjects.filter(s => s.classId === currentUser?.classId);
        if (selectedPeriodId) mySubjects = mySubjects.filter(s => s.semester === selectedPeriodId);

        const myGrades = grades.filter(g => g.studentId === currentUser?.username);
        const processedData = mySubjects.map(sub => {
            const grade: Partial<SubjectGrade> = myGrades.find(g => g.subjectId === sub.id) || {};
            const score10 = calculateSubjectScore(grade.midtermScore, grade.finalScore, sub);
            const converted = convertScoreToLetter(score10);
            return { subject: sub, grade, score10, converted };
        });

        const { gpa10, gpa4, totalCredits, gpa4Num } = calculateGPA(myGrades, mySubjects);
        const classification = getClassification(gpa4Num);

        return (
            <div className="space-y-8 animate-fadeIn">
                {/* Nút Trang chủ */}
                <div className="flex justify-end">
                    <button
                        onClick={() => navigate('/')}
                        className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-bold rounded-xl hover:from-emerald-600 hover:to-teal-700 transition-all shadow-lg shadow-emerald-200 hover:shadow-xl hover:scale-105"
                    >
                        <Home size={20} />
                        <span>Trang chủ</span>
                    </button>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard
                        title="Tổng Tín Chỉ"
                        value={totalCredits}
                        subtext="Tích lũy học kỳ này"
                        icon={BookOpen}
                        colorClass="text-blue-600"
                    />
                    <StatCard
                        title="GPA (Hệ 10)"
                        value={gpa10}
                        icon={TrendingUp}
                        colorClass="text-indigo-600"
                    />
                    <StatCard
                        title="GPA (Hệ 4)"
                        value={gpa4}
                        icon={Award}
                        colorClass="text-purple-600"
                    />
                    <StatCard
                        title="Xếp Loại"
                        value={classification}
                        icon={GraduationCap}
                        colorClass={getClassificationColor(gpa4Num)}
                    />
                </div>

                {/* Table */}
                <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
                    <div className="p-5 bg-white border-b border-gray-100 flex flex-wrap justify-between items-center gap-4">
                        <div className="flex items-center gap-2">
                            <div className="bg-emerald-100 p-2 rounded-lg text-emerald-600"><Book size={20} /></div>
                            <h3 className="font-bold text-gray-800 text-lg">Bảng Tính Điểm</h3>
                        </div>
                        <div className="flex items-center gap-2 bg-gray-50 rounded-lg p-1 border border-gray-200">
                            <Calendar size={16} className="text-gray-400 ml-2" />
                            <select
                                className="bg-transparent text-sm font-semibold text-gray-700 outline-none p-1.5"
                                value={selectedPeriodId}
                                onChange={e => setSelectedPeriodId(e.target.value)}
                            >
                                <option value="">Tất cả học kỳ</option>
                                {periods.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                            </select>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-gray-50 text-gray-500 uppercase text-[11px] font-bold tracking-wider">
                                <tr>
                                    <th className="px-6 py-4">Môn Học</th>
                                    <th className="px-4 py-4 text-center">TC</th>
                                    <th className="px-4 py-4 text-center">Tỉ lệ</th>
                                    <th className="px-0 py-0 text-center w-24 bg-emerald-50/50 border-l border-r border-emerald-100 text-emerald-800">Điểm GK</th>
                                    <th className="px-0 py-0 text-center w-24 bg-emerald-50/50 border-r border-emerald-100 text-emerald-800">Điểm CK</th>
                                    <th className="px-4 py-4 text-center">TK (10)</th>
                                    <th className="px-4 py-4 text-center">Chữ</th>
                                    <th className="px-4 py-4 text-center">Hệ 4</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {processedData.length === 0 && (
                                    <tr><td colSpan={8} className="p-10 text-center text-gray-400 italic">Chưa có môn học nào trong học kỳ này.</td></tr>
                                )}
                                {processedData.map((item) => (
                                    <tr key={item.subject.id} className="hover:bg-gray-50/80 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="font-bold text-gray-800 text-base mb-0.5">{item.subject.name}</div>
                                            <div className="text-xs text-gray-400 flex items-center gap-1">
                                                <span className="w-1.5 h-1.5 rounded-full bg-gray-300"></span>
                                                {periods.find(p => p.id === item.subject.semester)?.name || 'N/A'}
                                            </div>
                                        </td>
                                        <td className="px-4 py-4 text-center text-gray-600 font-medium">{item.subject.credits}</td>
                                        <td className="px-4 py-4 text-center">
                                            <span className="text-[10px] bg-gray-100 text-gray-500 px-2 py-1 rounded-full font-bold">
                                                {item.subject.midtermWeight}/{item.subject.finalWeight}
                                            </span>
                                        </td>
                                        <td className="p-0 border-l border-r border-gray-100 h-16 w-24">
                                            <ExcelNumber
                                                value={item.grade.midtermScore}
                                                onChange={(val) => handleGradeChange(currentUser!.username, item.subject.id, 'midtermScore', val)}
                                                className="text-lg"
                                            />
                                        </td>
                                        <td className="p-0 border-r border-gray-100 h-16 w-24">
                                            <ExcelNumber
                                                value={item.grade.finalScore}
                                                onChange={(val) => handleGradeChange(currentUser!.username, item.subject.id, 'finalScore', val)}
                                                className="text-lg"
                                            />
                                        </td>
                                        <td className="px-4 py-4 text-center font-bold text-gray-800 text-base">
                                            {item.score10 !== null ? item.score10 : <span className="text-gray-300">-</span>}
                                        </td>
                                        <td className="px-4 py-4 text-center">
                                            <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold ${item.converted.char === 'F' ? 'bg-red-100 text-red-600' :
                                                item.converted.char === '-' ? 'bg-gray-100 text-gray-400' :
                                                    'bg-emerald-100 text-emerald-700'
                                                }`}>
                                                {item.converted.char}
                                            </span>
                                        </td>
                                        <td className="px-4 py-4 text-center font-mono font-bold text-gray-700">
                                            {item.score10 !== null ? item.converted.gpa4 : '-'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        );
    };

    // --- ADMIN VIEW ---
    const renderAdminView = () => (
        <div className="animate-fadeIn">
            {/* Modern Tabs */}
            <div className="flex justify-center mb-8">
                <div className="bg-gray-100 p-1 rounded-xl inline-flex shadow-inner">
                    <button
                        onClick={() => setActiveTab('config')}
                        className={`px-6 py-2.5 rounded-lg text-sm font-bold flex items-center gap-2 transition-all ${activeTab === 'config'
                            ? 'bg-white text-emerald-600 shadow-sm'
                            : 'text-gray-500 hover:text-gray-700'
                            }`}
                    >
                        <BookOpen size={18} /> Cấu hình Môn học
                    </button>
                    <button
                        onClick={() => setActiveTab('summary')}
                        className={`px-6 py-2.5 rounded-lg text-sm font-bold flex items-center gap-2 transition-all ${activeTab === 'summary'
                            ? 'bg-white text-emerald-600 shadow-sm'
                            : 'text-gray-500 hover:text-gray-700'
                            }`}
                    >
                        <GraduationCap size={18} /> Thống kê GPA
                    </button>
                </div>
            </div>

            {activeTab === 'config' && (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden flex flex-col h-[600px]">
                    <div className="p-4 bg-gray-50/80 backdrop-blur border-b flex flex-wrap justify-between items-center gap-4">
                        <div className="flex gap-3 w-full md:w-auto">
                            <div className="relative group">
                                <select
                                    className="appearance-none border border-gray-200 bg-white pl-4 pr-10 py-2.5 rounded-xl text-sm font-semibold text-gray-700 outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm min-w-[200px]"
                                    value={selectedClassId}
                                    onChange={e => setSelectedClassId(e.target.value)}
                                >
                                    <option value="">-- Chọn Lớp --</option>
                                    {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400"><Search size={16} /></div>
                            </div>

                            <div className="relative group">
                                <select
                                    className="appearance-none border border-gray-200 bg-white pl-4 pr-10 py-2.5 rounded-xl text-sm font-semibold text-gray-700 outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm min-w-[200px]"
                                    value={selectedPeriodId}
                                    onChange={e => setSelectedPeriodId(e.target.value)}
                                >
                                    <option value="">-- Chọn Học Kỳ --</option>
                                    {periods.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                                </select>
                                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400"><Calendar size={16} /></div>
                            </div>
                        </div>

                        <div className="flex gap-2">
                            <button onClick={() => navigate('/gpa/periods')} className="text-sm bg-white text-gray-600 border border-gray-200 px-4 py-2.5 rounded-xl flex items-center gap-2 hover:bg-gray-50 hover:border-gray-300 font-medium shadow-sm transition-colors">
                                <Calendar size={16} /> Quản lý HK
                            </button>
                            <button onClick={loadInitData} className="bg-emerald-50 text-emerald-600 hover:bg-emerald-100 p-2.5 rounded-xl transition-colors" title="Tải lại">
                                <RefreshCw size={18} />
                            </button>
                        </div>
                    </div>

                    {selectedClassId && selectedPeriodId ? (
                        <div className="overflow-auto flex-1 bg-white">
                            <table className="w-full text-sm text-left border-collapse">
                                <thead className="bg-gray-50 text-gray-600 uppercase text-xs font-bold border-b border-gray-200 sticky top-0 z-10 shadow-sm">
                                    <tr>
                                        <th className="p-4 w-1/3">Tên Môn Học</th>
                                        <th className="p-4 text-center w-24">Tín Chỉ</th>
                                        <th className="p-4 text-center w-24">% GK</th>
                                        <th className="p-4 text-center w-24">% CK</th>
                                        <th className="p-4 text-center w-20">Xóa</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {subjects.filter(s => s.classId === selectedClassId && s.semester === selectedPeriodId).map(sub => (
                                        <tr key={sub.id} className="hover:bg-gray-50 group">
                                            <td className="p-0 h-12 border-r border-gray-100">
                                                <ExcelText
                                                    value={sub.name}
                                                    onChange={val => handleLocalSubjectChange(sub.id, 'name', val)}
                                                    onBlur={() => handleSaveSubject(sub.id)}
                                                />
                                            </td>
                                            <td className="p-0 h-12 border-r border-gray-100">
                                                <ExcelNumber
                                                    value={sub.credits}
                                                    onChange={val => handleLocalSubjectChange(sub.id, 'credits', parseInt(val) || 0)}
                                                    onBlur={() => handleSaveSubject(sub.id)}
                                                />
                                            </td>
                                            <td className="p-0 h-12 border-r border-gray-100 bg-blue-50/30">
                                                <ExcelNumber
                                                    value={sub.midtermWeight}
                                                    onChange={val => handleLocalSubjectChange(sub.id, 'midtermWeight', parseInt(val) || 0)}
                                                    onBlur={() => handleSaveSubject(sub.id)}
                                                />
                                            </td>
                                            <td className="p-0 h-12 border-r border-gray-100 bg-blue-50/30">
                                                <ExcelNumber
                                                    value={sub.finalWeight}
                                                    onChange={val => handleLocalSubjectChange(sub.id, 'finalWeight', parseInt(val) || 0)}
                                                    onBlur={() => handleSaveSubject(sub.id)}
                                                />
                                            </td>
                                            <td className="p-0 text-center align-middle">
                                                <button
                                                    type="button"
                                                    onClick={(e) => handleDeleteSubject(e, sub.id, sub.name)}
                                                    className="text-red-400 hover:bg-red-50 hover:text-red-600 p-2 rounded-lg transition-colors cursor-pointer"
                                                    title="Xóa môn học này"
                                                >
                                                    <Trash2 size={18} className="pointer-events-none" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}

                                    {/* ADD NEW ROW */}
                                    <tr className="bg-emerald-50/40">
                                        <td className="p-0 h-12 border-r border-emerald-100 relative">
                                            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-500 pointer-events-none">
                                                <PlusCircle size={16} />
                                            </div>
                                            <div className="w-full h-full pl-8">
                                                <ExcelText
                                                    value={newRowData.name}
                                                    onChange={val => setNewRowData({ ...newRowData, name: val })}
                                                    placeholder="Nhập tên môn mới..."
                                                    autoFocus={false}
                                                />
                                            </div>
                                        </td>
                                        <td className="p-0 h-12 border-r border-emerald-100">
                                            <ExcelNumber
                                                value={newRowData.credits}
                                                onChange={val => setNewRowData({ ...newRowData, credits: parseInt(val) || 0 })}
                                            />
                                        </td>
                                        <td className="p-0 h-12 border-r border-emerald-100">
                                            <ExcelNumber
                                                value={newRowData.midW}
                                                onChange={val => {
                                                    const midW = Math.max(0, Math.min(100, parseInt(val) || 0));
                                                    setNewRowData({ ...newRowData, midW, finalW: 100 - midW });
                                                }}
                                            />
                                        </td>
                                        <td className="p-0 h-12 border-r border-emerald-100">
                                            <ExcelNumber
                                                value={newRowData.finalW}
                                                onChange={val => {
                                                    const finalW = Math.max(0, Math.min(100, parseInt(val) || 0));
                                                    setNewRowData({ ...newRowData, finalW, midW: 100 - finalW });
                                                }}
                                            />
                                        </td>
                                        <td className="p-0 text-center align-middle">
                                            <button
                                                onClick={handleQuickAddSubject}
                                                className="bg-emerald-500 text-white rounded-lg p-1.5 hover:bg-emerald-600 shadow-md shadow-emerald-200 transition-all active:scale-95"
                                                title="Thêm Môn"
                                            >
                                                <Check size={16} />
                                            </button>
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center text-gray-400 gap-4 bg-gray-50/50">
                            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center text-gray-300">
                                <Book size={40} />
                            </div>
                            <div className="text-center">
                                <p className="font-bold text-gray-600 text-lg">Chưa chọn dữ liệu</p>
                                <p className="text-sm">Vui lòng chọn Lớp & Học kỳ ở trên để bắt đầu.</p>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Summary Tab (Simplified for brevity as Logic is same) */}
            {activeTab === 'summary' && (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 min-h-[600px] flex flex-col">
                    <div className="p-4 border-b flex gap-4 bg-gray-50/80 backdrop-blur items-center">
                        <select className="border border-gray-200 p-2.5 rounded-xl text-sm font-semibold outline-none focus:ring-2 ring-emerald-500" value={selectedClassId} onChange={e => setSelectedClassId(e.target.value)}>
                            <option value="">-- Chọn Lớp Thống kê --</option>
                            {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                        <select className="border border-gray-200 p-2.5 rounded-xl text-sm font-semibold outline-none focus:ring-2 ring-emerald-500" value={selectedPeriodId} onChange={e => setSelectedPeriodId(e.target.value)}>
                            <option value="">-- Tính GPA Tích lũy (Tất cả) --</option>
                            {periods.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                    </div>
                    {selectedClassId ? (
                        <div className="overflow-auto flex-1">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-gray-50 text-gray-600 uppercase text-xs font-bold sticky top-0 z-10">
                                    <tr>
                                        <th className="p-4 w-16 text-center">STT</th>
                                        <th className="p-4">Sinh viên</th>
                                        <th className="p-4 text-center">TC Đạt</th>
                                        <th className="p-4 text-center">GPA (10)</th>
                                        <th className="p-4 text-center">GPA (4)</th>
                                        <th className="p-4 text-center">Xếp loại</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {sortedStudents.map((std, idx) => {
                                        const studentGrades = grades.filter(g => g.studentId === std.id);
                                        let filteredSubjects = subjects;
                                        if (selectedPeriodId) {
                                            filteredSubjects = subjects.filter(s => s.semester === selectedPeriodId);
                                        }

                                        const { gpa10, gpa4, totalCredits, gpa4Num } = calculateGPA(studentGrades, filteredSubjects);
                                        const rank = getClassification(gpa4Num);
                                        const rankColor = totalCredits > 0
                                            ? `${getClassificationColor(gpa4Num)} font-bold`
                                            : 'text-gray-500';
                                        return (
                                            <tr key={std.id} className="hover:bg-gray-50 transition-colors">
                                                <td className="p-4 text-center text-gray-500">{idx + 1}</td>
                                                <td className="p-4">
                                                    <div className="font-bold text-gray-800">{std.lastName} {std.firstName}</div>
                                                    <div className="text-xs text-gray-400 font-mono">{std.id}</div>
                                                </td>
                                                <td className="p-4 text-center font-medium">{totalCredits}</td>
                                                <td className="p-4 text-center font-medium text-gray-600">{gpa10}</td>
                                                <td className="p-4 text-center font-bold text-blue-700 bg-blue-50/30 rounded-lg">{gpa4}</td>
                                                <td className={`p-4 text-center ${rankColor}`}>{rank}</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    ) : <div className="flex items-center justify-center flex-1 text-gray-400 font-medium">Vui lòng chọn lớp để xem thống kê.</div>}
                </div>
            )}
        </div>
    );

    return (
        <div className="p-6 max-w-full min-h-screen bg-gray-50/50">
            <div className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
                <div>
                    <h1 className="text-3xl font-black text-gray-800 flex items-center gap-3 mb-2">
                        <div className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white p-2 rounded-xl shadow-lg shadow-emerald-200">
                            <Calculator size={28} />
                        </div>
                        {isStudent ? 'Cổng Thông Tin Đào Tạo' : 'Quản Lý Đào Tạo & GPA'}
                    </h1>
                    <p className="text-gray-500 font-medium ml-1">
                        {isStudent ? 'Theo dõi tiến độ học tập và điểm số cá nhân.' : 'Hệ thống quản lý tín chỉ và tính điểm trung bình.'}
                    </p>
                </div>
            </div>

            {isStudent ? renderStudentView() : renderAdminView()}

            {/* Back to Top Button */}
            {showBackToTop && (
                <button
                    onClick={scrollToTop}
                    className="fixed bottom-6 right-6 z-50 p-3 bg-emerald-600 text-white rounded-full shadow-lg hover:bg-emerald-700 transition-all duration-300 hover:scale-110"
                    title="Quay lại đầu trang"
                >
                    <ArrowUp size={24} />
                </button>
            )}
        </div>
    );
};

export default GPAManager;
