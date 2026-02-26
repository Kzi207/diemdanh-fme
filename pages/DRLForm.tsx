
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { getStudents, getDRLScores, saveDRLScore, getCurrentUser, uploadProofImage, getGradingPeriods, deleteProofImage } from '../services/storage';
import { Student, DRLScore, User, GradingPeriod } from '../types';
import { Save, ArrowLeft, CheckCircle, Upload, Image as ImageIcon, Trash2, ExternalLink, Loader2, Eye, X, AlertTriangle, Cloud, CloudOff, RefreshCw, Lock, Home, Repeat, Undo2, Calendar, FileText, Download, Check, ArrowUp, Award } from 'lucide-react';
import jsPDF from 'jspdf';

const CRITERIA = [
    { id: 'I', content: 'I. Đánh giá về ý thức tham gia học tập', max: 20 },
    { id: 'I.1', content: '1. Kết quả học tập (TB: 2đ, Khá: 3đ, Giỏi: 4đ, Xuất sắc: 5đ)', max: 5, parent: 'I', category: 'Học tập', activity: 'Kết quả học tập' },
    { id: 'I.2', content: '2. Có giấy chứng nhận tham gia lớp kỹ năng học tập', max: 3, parent: 'I', category: 'Học tập', activity: 'Lớp kỹ năng học tập' },
    { id: 'I.3', content: '3. Tham gia Hội thảo / Tọa đàm (3đ/lần)', max: 10, parent: 'I', category: 'Học tập', activity: 'Hội thảo / Tọa đàm' },
    { id: 'I.4', content: '4. Thi học thuật cấp Khoa/Trường (Tham gia: 3đ, Giải: 4-7đ)', max: 7, parent: 'I', category: 'Học tập', activity: 'Thi học thuật cấp Khoa/Trường' },
    { id: 'I.5', content: '5. Thi học thuật cấp Ngoài trường (Tham gia: 4đ, Giải: 5-8đ)', max: 8, parent: 'I', category: 'Học tập', activity: 'Thi học thuật ngoài trường' },
    { id: 'I.6', content: '6. Báo cáo khoa học cấp Khoa (Đạt: 3-8đ)', max: 8, parent: 'I', category: 'Học tập', activity: 'Báo cáo khoa học' },
    { id: 'I.7', content: '7. NCKH cấp Trường (Đạt: 5-10đ)', max: 10, parent: 'I', category: 'Học tập', activity: 'Nghiên cứu khoa học' },
    { id: 'I.8', content: '8. Viết bài báo khoa học (5-8đ)', max: 8, parent: 'I', category: 'Học tập', activity: 'Bài báo khoa học' },
    { id: 'I.9', content: '9. Thi khởi nghiệp cấp Trường (Tham gia: 3đ, Giải: 4-7đ)', max: 7, parent: 'I', category: 'Học tập', activity: 'Thi khởi nghiệp' },
    { id: 'I.10', content: '10. Thi khởi nghiệp Ngoài trường (Tham gia: 4đ, Giải: 5-8đ)', max: 8, parent: 'I', category: 'Học tập', activity: 'Khởi nghiệp ngoài trường' },
    { id: 'I.11', content: '11. Thành viên CLB học thuật (2đ/HK)', max: 2, parent: 'I', category: 'Học tập', activity: 'CLB học thuật' },
    { id: 'I.12', content: '12. Các hoạt động học thuật khác', max: 5, parent: 'I', category: 'Học tập', activity: 'Hoạt động khác' },
    { id: 'II', content: 'II. Đánh giá về ý thức chấp hành nội quy, quy chế', max: 25 },
    { id: 'II.1', content: '1. Ý thức, thái độ trong học tập (Đi học đầy đủ, đúng giờ)', max: 5, parent: 'II', category: 'Nội quy', activity: 'Ý thức học tập' },
    { id: 'II.2', content: '2. Chấp hành tốt nội quy, quy chế Nhà trường', max: 5, parent: 'II', category: 'Nội quy', activity: 'Chấp hành nội quy' },
    { id: 'II.3', content: '3. Thực hiện tốt quy chế thi, kiểm tra', max: 5, parent: 'II', category: 'Nội quy', activity: 'Quy chế thi kiểm tra' },
    { id: 'II.4', content: '4. Chấp hành quy định thư viện', max: 5, parent: 'II', category: 'Nội quy', activity: 'Quy định thư viện' },
    { id: 'II.5', content: '5. Bảo vệ tài sản, phòng học', max: 5, parent: 'II', category: 'Nội quy', activity: 'Bảo vệ tài sản' },
    { id: 'II.6', content: '6. Thực hiện đăng ký ngoại trú', max: 5, parent: 'II', category: 'Nội quy', activity: 'Đăng ký ngoại trú' },
    { id: 'II.7', content: '7. Mặc đồng phục đúng quy định', max: 5, parent: 'II', category: 'Nội quy', activity: 'Mặc đồng phục' },
    { id: 'II.8', content: '8. Tham gia sinh hoạt lớp với CVHT', max: 5, parent: 'II', category: 'Nội quy', activity: 'Sinh hoạt lớp' },
    { id: 'III', content: 'III. Đánh giá về ý thức tham gia hoạt động CT-XH, VH-VN-TT', max: 20 },
    { id: 'III.1', content: '1. Hoạt động bắt buộc do Khoa/Trường tổ chức (3đ/lần)', max: 10, parent: 'III', category: 'Chính trị', activity: 'Hoạt động bắt buộc' },
    { id: 'III.2', content: '2. Đại hội Chi đoàn/Chi hội, sinh hoạt Chi đoàn (3đ/lần)', max: 10, parent: 'III', category: 'Chính trị', activity: 'Chi đoàn/Chi hội' },
    { id: 'III.3', content: '3. Báo cáo chuyên đề chính trị trực tiếp/trực tuyến', max: 10, parent: 'III', category: 'Chính trị', activity: 'Báo cáo chính trị' },
    { id: 'III.4', content: '4. Hoạt động ngoại khóa Khoa/Trường/CLB (1-7đ)', max: 7, parent: 'III', category: 'Hoạt động', activity: 'Ngoại khóa Khoa/Trường' },
    { id: 'III.5', content: '5. Hoạt động ngoại khóa cấp Thành phố trở lên (1-8đ)', max: 8, parent: 'III', category: 'Hoạt động', activity: 'Ngoại khóa cấp TP' },
    { id: 'III.6', content: '6. Được kết nạp Đoàn', max: 5, parent: 'III', category: 'Chính trị', activity: 'Kết nạp Đoàn' },
    { id: 'III.7', content: '7. Được kết nạp Đảng', max: 8, parent: 'III', category: 'Chính trị', activity: 'Kết nạp Đảng' },
    { id: 'III.8', content: '8. Hoạt động điều động của Đoàn/Hội (2-4đ)', max: 10, parent: 'III', category: 'Hoạt động', activity: 'Hoạt động điều động' },
    { id: 'III.9', content: '9. Thành viên các CLB/Đội/Nhóm (2đ/HK)', max: 2, parent: 'III', category: 'Hoạt động', activity: 'CLB/Đội/Nhóm' },
    { id: 'III.10', content: '10. Học tập các bài lý luận chính trị (4đ/lần)', max: 4, parent: 'III', category: 'Chính trị', activity: 'Lý luận chính trị' },
    { id: 'III.11', content: '11. Hoạt động đền ơn đáp nghĩa, thắp nến tri ân (3đ/lần)', max: 10, parent: 'III', category: 'Hoạt động', activity: 'Đền ơn tri ân' },
    { id: 'III.12', content: '12. Lao động tình nguyện tại Trường (3đ/lần)', max: 10, parent: 'III', category: 'Hoạt động', activity: 'Lao động tình nguyện' },
    { id: 'III.13', content: '13. Khen thưởng trong phong trào (5-7đ)', max: 7, parent: 'III', category: 'Thành tích', activity: 'Khen thưởng phong trào' },
    { id: 'III.14', content: '14. Tập thể được khen thưởng (1đ/lần)', max: 2, parent: 'III', category: 'Thành tích', activity: 'Khen thưởng tập thể' },
    { id: 'III.15', content: '15. Các hoạt động khác (1-3đ)', max: 5, parent: 'III', category: 'Hoạt động', activity: 'Hoạt động khác' },
    { id: 'IV', content: 'IV. Đánh giá về ý thức công dân trong quan hệ cộng đồng', max: 25 },
    { id: 'IV.1', content: '1. Chấp hành luật pháp, tuyên truyền pháp luật (10đ)', max: 10, parent: 'IV', category: 'Cộng đồng', activity: 'Chấp hành pháp luật' },
    { id: 'IV.2', content: '2. Tương thân tương ái, giúp đỡ người khó khăn (5đ)', max: 5, parent: 'IV', category: 'Cộng đồng', activity: 'Giúp đỡ cộng đồng' },
    { id: 'IV.3', content: '3. Được biểu dương người tốt việc tốt (5đ)', max: 5, parent: 'IV', category: 'Cộng đồng', activity: 'Biểu dương' },
    { id: 'IV.4', content: '4. Giao lưu các CLB/Đội/Nhóm (3-5đ)', max: 5, parent: 'IV', category: 'Cộng đồng', activity: 'Giao lưu CLB' },
    { id: 'IV.5', content: '5. Chương trình Tư vấn tuyển sinh (5đ)', max: 5, parent: 'IV', category: 'Cộng đồng', activity: 'Tư vấn tuyển sinh' },
    { id: 'IV.6', content: '6. Công tác nhập học (5đ)', max: 5, parent: 'IV', category: 'Cộng đồng', activity: 'Nhập học' },
    { id: 'IV.7', content: '7. Công tác khám sức khỏe đầu khóa (5đ)', max: 5, parent: 'IV', category: 'Cộng đồng', activity: 'Khám sức khỏe' },
    { id: 'IV.8', content: '8. Công tác Ngày hội việc làm (5đ)', max: 5, parent: 'IV', category: 'Cộng đồng', activity: 'Ngày hội việc làm' },
    { id: 'IV.9', content: '9. Công tác Lễ tốt nghiệp (5đ)', max: 5, parent: 'IV', category: 'Cộng đồng', activity: 'Lễ tốt nghiệp' },
    { id: 'IV.10', content: '10. Công tác kiểm tra hồ sơ (5đ)', max: 5, parent: 'IV', category: 'Cộng đồng', activity: 'Kiểm tra hồ sơ' },
    { id: 'IV.11', content: '11. Phiên giao dịch việc làm (1-3đ)', max: 5, parent: 'IV', category: 'Cộng đồng', activity: 'Giao dịch việc làm' },
    { id: 'IV.12', content: '12. Hiến máu tình nguyện (10đ/lần)', max: 10, parent: 'IV', category: 'Cộng đồng', activity: 'Hiến máu' },
    { id: 'IV.13', content: '13. Xuân tình nguyện (4-5đ)', max: 5, parent: 'IV', category: 'Cộng đồng', activity: 'Xuân tình nguyện' },
    { id: 'IV.14', content: '14. Mùa hè xanh (5-7đ)', max: 7, parent: 'IV', category: 'Cộng đồng', activity: 'Mùa hè xanh' },
    { id: 'IV.15', content: '15. Ngày Chủ nhật xanh (3-5đ)', max: 5, parent: 'IV', category: 'Cộng đồng', activity: 'Chủ nhật xanh' },
    { id: 'IV.16', content: '16. Thứ Bảy tình nguyện (3-5đ)', max: 5, parent: 'IV', category: 'Cộng đồng', activity: 'Thứ Bảy tình nguyện' },
    { id: 'IV.17', content: '17. Chào đón tân sinh viên (3-5đ)', max: 5, parent: 'IV', category: 'Cộng đồng', activity: 'Chào đón tân sinh viên' },
    { id: 'IV.18', content: '18. Hoạt động PTBV, Trách nhiệm xã hội (1-3đ)', max: 5, parent: 'IV', category: 'Cộng đồng', activity: 'PTBV/Trách nhiệm xã hội' },
    { id: 'V', content: 'V. Tham gia công tác cán bộ lớp, thành tích đặc biệt', max: 10 },
    { id: 'V.1', content: '1. Tham gia tích cực phong trào Lớp/Đoàn/Hội (3đ)', max: 3, parent: 'V', category: 'Cán bộ', activity: 'Phong trào' },
    { id: 'V.2', content: '2. Cán bộ Lớp/Đoàn/Hội hoàn thành nhiệm vụ (3-5đ)', max: 5, parent: 'V', category: 'Cán bộ', activity: 'Cán bộ hoàn thành NV' },
    { id: 'V.3', content: '3. Đạt giải về học tập, NCKH (3-6đ)', max: 6, parent: 'V', category: 'Thành tích', activity: 'Giải học tập/NCKH' },
    { id: 'V.4', content: '4. Bằng khen UBND Tỉnh/Thành phố (5đ)', max: 5, parent: 'V', category: 'Thành tích', activity: 'Bằng khen' },
    { id: 'V.5', content: '5. Sinh viên 5 tốt cấp Trường/Đoàn viên tiêu biểu (6đ)', max: 6, parent: 'V', category: 'Thành tích', activity: '5 tốt cấp Trường' },
    { id: 'V.6', content: '6. Sinh viên 5 tốt cấp Thành/Trung ương (10đ)', max: 10, parent: 'V', category: 'Thành tích', activity: '5 tốt cấp Thành' },
    { id: 'V.7', content: '7. Đạt danh hiệu Đoàn viên ưu tú (6đ)', max: 6, parent: 'V', category: 'Thành tích', activity: 'Đoàn viên ưu tú' },
    { id: 'V.8', content: '8. Giấy khen tập thể của Đoàn (2đ)', max: 2, parent: 'V', category: 'Thành tích', activity: 'Khen tập thể' },
];

const DRLForm: React.FC = () => {
    const { studentId } = useParams<{ studentId: string }>();
    const navigate = useNavigate();
    const location = useLocation();
    const currentUser = getCurrentUser();

    const [student, setStudent] = useState<Student | null>(null);
    const [scoreData, setScoreData] = useState<DRLScore | null>(null);
    const [currentPeriodId, setCurrentPeriodId] = useState<string>('');
    const [periods, setPeriods] = useState<GradingPeriod[]>([]);

    const [scores, setScores] = useState<Record<string, Record<string, number>>>({ self: {}, class: {} });
    const [proofs, setProofs] = useState<Record<string, string>>({});

    const [uploadingId, setUploadingId] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const targetCriteriaRef = useRef<string>("");

    const [previewImage, setPreviewImage] = useState<string | null>(null);
    const [imageError, setImageError] = useState(false);
    const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
    const isFirstRun = useRef(true);
    const [isLocked, setIsLocked] = useState(false);
    const [lockReason, setLockReason] = useState('');
    const [isExporting, setIsExporting] = useState(false);

    // Helper: Check visibility of class score column
    const getVisibility = useCallback(() => {
        const role = currentUser?.role || '';
        const status = scoreData?.status || '';
        return ['admin', 'monitor'].includes(role) || status === 'approved';
    }, [currentUser?.role, scoreData?.status]);

    // Memoized visibility
    const visibility = useMemo(() => ({ class: getVisibility() }), [getVisibility]);

    // Initialize: load periods and check lock
    useEffect(() => {
        const init = async () => {
            const params = new URLSearchParams(location.search);
            let pid = params.get('period');
            const periodsList = await getGradingPeriods();
            setPeriods(periodsList);

            if (!pid && periodsList.length > 0) {
                pid = periodsList[periodsList.length - 1].id;
            } else if (!pid) {
                pid = 'HK1_2024';
            }

            const targetPeriod = periodsList.find(p => p.id === pid);
            if (targetPeriod && currentUser?.role === 'student') {
                const now = new Date();
                const start = targetPeriod.startDate ? new Date(targetPeriod.startDate) : null;
                const end = targetPeriod.endDate ? new Date(targetPeriod.endDate) : null;
                if (end) end.setHours(23, 59, 59, 999);

                if (start && now < start) {
                    setIsLocked(true);
                    setLockReason(`Đợt chấm chưa mở. Bắt đầu từ: ${start.toLocaleDateString('vi-VN')}`);
                } else if (end && now > end) {
                    setIsLocked(true);
                    setLockReason(`Đợt chấm đã kết thúc vào: ${end.toLocaleDateString('vi-VN')}`);
                } else {
                    setIsLocked(false);
                    setLockReason('');
                }
            }

            setCurrentPeriodId(pid);
            if (studentId) loadData(studentId, pid);
        };
        init();
    }, [studentId, location.search]);

    useEffect(() => setImageError(false), [previewImage]);

    // Auto-save when scores change
    useEffect(() => {
        if (isFirstRun.current || !student || !currentUser) {
            isFirstRun.current = false;
            return;
        }

        // Admin luôn được auto-save, sinh viên chỉ auto-save khi không bị locked
        if (isLocked && currentUser.role === 'student') {
            return;
        }

        setAutoSaveStatus('saving');
        const timer = setTimeout(async () => {
            try {
                await saveToDatabase(scoreData?.status || 'draft');
                setAutoSaveStatus('saved');
            } catch (e) {
                setAutoSaveStatus('error');
            }
        }, 1500);

        return () => clearTimeout(timer);
    }, [scores, proofs, isLocked, student, currentUser, scoreData?.status]);

    const loadData = async (id: string, periodId: string) => {
        const students = await getStudents();
        const s = students.find(st => st.id === id);
        if (s) setStudent(s);

        const allScores = await getDRLScores();
        const existing = allScores.find(sc => sc.studentId === id && sc.semester === periodId);

        if (existing) {
            setScoreData(existing);
            if (existing.details) {
                setScores({
                    self: existing.details.self || {},
                    class: existing.details.class || {}
                });
                setProofs(existing.details.proofs || {});
            }
        } else {
            setScores({ self: {}, class: {} });
            setProofs({});
            setScoreData(null);
        }
        setTimeout(() => { isFirstRun.current = false; }, 500);
    };

    const calculateTotal = (scoresObj: Record<string, number>) => {
        let finalTotal = 0;
        CRITERIA.filter(c => !c.parent).forEach(group => {
            let groupSum = 0;
            CRITERIA.filter(c => c.parent === group.id).forEach(child => {
                groupSum += (scoresObj[child.id] || 0);
            });
            finalTotal += Math.min(groupSum, group.max);
        });
        return Math.min(100, Math.max(0, finalTotal));
    };

    const getGroupTotal = (scoresObj: Record<string, number>, groupId: string) => {
        let groupSum = 0;
        const children = CRITERIA.filter(c => c.parent === groupId);
        children.forEach(child => {
            groupSum += (scoresObj[child.id] || 0);
        });
        return groupSum;
    };

    const saveToDatabase = async (status: string, proofsOverride?: Record<string, string>) => {
        if (!student || !currentUser || !currentPeriodId) return;
        
        // Admin không bị ảnh hưởng bởi isLocked
        // Sinh viên chỉ bị chặn nếu isLocked và không phải đang hủy nộp
        if (isLocked && currentUser.role === 'student' && status !== 'draft') return;

        const totals = {
            self: calculateTotal(scores.self),
            class: calculateTotal(scores.class)
        };

        let bestFinalScore = totals.self;
        if (totals.class > 0 || Object.keys(scores.class).length > 0) bestFinalScore = totals.class;

        const payload: DRLScore = {
            id: scoreData?.id || `${student.id}_${currentPeriodId}`,
            studentId: student.id,
            semester: currentPeriodId,
            selfScore: totals.self,
            classScore: totals.class,
            finalScore: bestFinalScore,
            details: { ...scores, proofs: proofsOverride || proofs },
            status: status as any
        };

        await saveDRLScore(payload);
        setScoreData(payload);
        return payload;
    };

    const handleSave = useCallback(async (isSubmit: boolean = false) => {
        if (isLocked && currentUser?.role === 'student') return;
        
        let newStatus = scoreData?.status || 'draft';
        
        if (isSubmit) {
            // Chỉ sinh viên mới đổi status sang 'submitted' khi nộp
            if (currentUser?.role === 'student') {
                newStatus = 'submitted';
                // Lưu một lần cuối trước khi nộp (vì có thể có thay đổi chưa lưu)
                await saveToDatabase(newStatus);
                alert("Đã nộp phiếu chấm thành công! Toàn bộ điểm và minh chứng đã được lưu.");
                navigate('/', { state: { selectedClassId: student?.classId, selectedPeriodId: currentPeriodId } });
                return;
            }
            // Admin/Monitor không đổi status khi "Lưu & Gửi", chỉ lưu điểm
            // Status chỉ thay đổi khi họ nhấn "Duyệt All"
        }

        await saveToDatabase(newStatus);
        setAutoSaveStatus('saved');
        if (isSubmit && currentUser?.role !== 'student') {
            alert("Đã lưu điểm chấm thành công!");
        }
    }, [isLocked, scoreData?.status, currentUser?.role, student?.classId, currentPeriodId, navigate, saveToDatabase]);

    const handleUnsubmit = useCallback(async () => {
        if (!currentUser || currentUser.role !== 'student') {
            alert("Chỉ sinh viên mới có thể hủy nộp.");
            return;
        }
        if (!scoreData || scoreData.status !== 'submitted') {
            alert("Chỉ có thể hủy nộp khi đã nộp phiếu.");
            return;
        }
        if (!window.confirm("Bạn có chắc muốn HỦY NỘP để chỉnh sửa lại?")) return;
        try {
            // Cập nhật state local NGAY LẬP TỨC để UI phản ánh
            const newScoreData = { ...scoreData, status: 'draft' as any };
            setScoreData(newScoreData);
            
            // Mở khóa ngay lập tức
            setIsLocked(false);
            setLockReason('');
            
            // Lưu vào database
            await saveToDatabase('draft');
            
            // Force re-render
            setScores(prev => ({ ...prev }));
            
            alert("Đã hủy nộp. Bạn có thể chỉnh sửa ngay bây giờ.");
        } catch (e) {
            alert("Lỗi: " + (e as Error).message);
            // Nếu lỗi, rollback
            setScoreData(prev => prev ? { ...prev, status: 'submitted' } : null);
        }
    }, [currentUser, scoreData, saveToDatabase]);

    const canEdit = (column: 'self' | 'class') => {
        if (!currentUser) return false;
        const role = currentUser.role;
        
        // Admin luôn có thể chỉnh sửa mọi cột, không bị ảnh hưởng bởi isLocked
        if (role === 'admin') return true;
        
        // Các role khác bị ảnh hưởng bởi isLocked
        if (isLocked) return false;
        
        if (role === 'student') return column === 'self' && (!scoreData || scoreData.status === 'draft');
        if (role === 'monitor' && column === 'class') return !scoreData || ['submitted'].includes(scoreData.status);
        return false;
    };

    const handleUploadClick = (criteriaId: string) => {
        if (isLocked) { alert("Đã hết hạn nộp minh chứng."); return; }
        targetCriteriaRef.current = criteriaId;
        fileInputRef.current?.click();
    };

    const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        const criteriaId = targetCriteriaRef.current;
        if (!file || !criteriaId || !student) return;
        if (file.size > 5 * 1024 * 1024) { alert("Vui lòng chọn ảnh nhỏ hơn 5MB."); return; }

        setUploadingId(criteriaId);
        try {
            const url = await uploadProofImage(file, student.id, criteriaId);
            setProofs(prev => ({ ...prev, [criteriaId]: url }));
        } catch (error) {
            alert("Lỗi upload ảnh: " + (error as Error).message);
        } finally {
            setUploadingId(null);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    }, [student]);

    const handleRemoveProof = useCallback(async (criteriaId: string) => {
        if (isLocked || !window.confirm("Bạn muốn xóa minh chứng này?")) return;
        setProofs(prev => { const newProofs = { ...prev }; delete newProofs[criteriaId]; return newProofs; });
        if (student) await deleteProofImage(student.id, criteriaId).catch(console.error);
    }, [isLocked, student]);

    const handleInputChange = useCallback((c: any, valueStr: string, type: 'self' | 'class') => {
        let val = valueStr === '' ? 0 : Math.min(Math.max(Number(valueStr), 0), c.max);
        if (valueStr !== '' && Number(valueStr) > c.max) alert(`Điểm không hợp lệ! Mục này tối đa là ${c.max} điểm.`);
        setScores(prev => ({ ...prev, [type]: { ...prev[type], [c.id]: val } }));
    }, []);

    // Xử lý nút Duyệt/Từ chối cho admin với logic toggle
    const handleApproveOrReject = useCallback((c: any, action: 'approve' | 'reject') => {
        const currentClassScore = scores.class[c.id] || 0;
        const selfScore = scores.self[c.id] || 0;
        
        if (action === 'approve') {
            // Nếu đã duyệt rồi (= điểm SV), toggle về 0
            // Nếu chưa duyệt, set = điểm SV
            const newVal = currentClassScore === selfScore && selfScore > 0 ? 0 : selfScore;
            setScores(prev => ({ ...prev, class: { ...prev.class, [c.id]: newVal } }));
        } else {
            // Nếu đã từ chối rồi (= 0), toggle về điểm SV
            // Nếu chưa từ chối, set = 0
            const newVal = currentClassScore === 0 ? selfScore : 0;
            setScores(prev => ({ ...prev, class: { ...prev.class, [c.id]: newVal } }));
        }
    }, [scores]);

    const handleApproveClass = useCallback(async () => {
        if (!window.confirm("Bạn có chắc muốn duyệt điểm cuối cùng?")) return;
        const newScores = { ...scores.class };
        CRITERIA.filter(c => c.parent).forEach(c => {
            if (newScores[c.id] === undefined) newScores[c.id] = scores.self[c.id] || 0;
        });
        setScores(prev => ({ ...prev, class: newScores }));
        await saveToDatabase('approved');
        alert("Đã duyệt điểm thành công!");
    }, [scores]);

    const handleExportPDF = useCallback(async () => {
        if (!student) return;
        setIsExporting(true);
        try {
            const doc = new jsPDF();
            const fontUrl = 'https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.1.66/fonts/Roboto/Roboto-Regular.ttf';
            const fontResponse = await fetch(fontUrl);
            const fontBuffer = await fontResponse.arrayBuffer();
            let binary = '';
            const bytes = new Uint8Array(fontBuffer);
            for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
            const base64Font = btoa(binary);

            doc.addFileToVFS('Roboto-Regular.ttf', base64Font);
            doc.addFont('Roboto-Regular.ttf', 'Roboto', 'normal');
            doc.setFont('Roboto');

            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();
            let yPos = 20;

            doc.setFontSize(14);
            doc.text('PHIẾU ĐÁNH GIÁ ĐIỂM RÈN LUYỆN', pageWidth / 2, yPos, { align: 'center' });
            yPos += 10;

            doc.setFontSize(11);
            doc.text(`Họ tên: ${student.lastName} ${student.firstName}`, 15, yPos);
            doc.text(`MSSV: ${student.id}`, 140, yPos);
            yPos += 7;
            doc.text(`Đợt: ${currentPeriodId}`, 15, yPos);
            doc.text(`Trạng thái: ${scoreData?.status || 'Nháp'}`, 140, yPos);
            yPos += 10;

            const cols = [{ header: 'Nội dung', w: 120 }, { header: 'Max', w: 20 }, { header: 'Tự chấm', w: 25 }, { header: 'Lớp', w: 25 }];
            let startX = 15;

            doc.setFillColor(230, 230, 230);
            doc.setFontSize(10);
            let currentX = startX;
            doc.rect(startX, yPos, 190, 8, 'F');
            cols.forEach(c => { doc.text(c.header, currentX + 2, yPos + 6); currentX += c.w; });
            yPos += 8;

            CRITERIA.forEach(c => {
                if (yPos > pageHeight - 20) { doc.addPage(); yPos = 20; }
                const isGroup = !c.parent;
                const rowHeight = isGroup ? 8 : 12;

                if (isGroup) {
                    doc.setFillColor(245, 245, 255);
                    doc.rect(startX, yPos, 190, rowHeight, 'F');
                    doc.text(c.content, startX + 2, yPos + 6);
                    doc.text(String(c.max), startX + 120 + 2, yPos + 6);

                    let x = startX + 140;
                    doc.text(String(getGroupTotal(scores.self, c.id)), x + 5, yPos + 6);
                    x += 25;
                    doc.text(String(visibility.class ? getGroupTotal(scores.class, c.id) : 0), x + 5, yPos + 6);
                    yPos += rowHeight;
                } else {
                    const splitText = doc.splitTextToSize(c.content, 115);
                    const dynamicHeight = Math.max(8, splitText.length * 5 + 4);
                    if (yPos + dynamicHeight > pageHeight - 10) { doc.addPage(); yPos = 20; }

                    doc.text(splitText, startX + 2, yPos + 5);
                    doc.text(String(c.max), startX + 120 + 2, yPos + 5);

                    let x = startX + 140;
                    doc.text(String(scores.self[c.id] || 0), x + 5, yPos + 5);
                    x += 25;
                    doc.text(String(visibility.class ? (scores.class[c.id] || 0) : 0), x + 5, yPos + 5);

                    doc.setDrawColor(220, 220, 220);
                    doc.line(startX, yPos + dynamicHeight, startX + 190, yPos + dynamicHeight);
                    yPos += dynamicHeight;
                }
            });

            if (yPos > pageHeight - 30) { doc.addPage(); yPos = 20; }
            yPos += 5;
            doc.setFillColor(255, 240, 200);
            doc.rect(startX, yPos, 190, 10, 'F');
            doc.setFontSize(12);
            doc.text("TỔNG ĐIỂM", startX + 80, yPos + 7);
            doc.text("100", startX + 120 + 2, yPos + 7);

            let x = startX + 140;
            doc.text(String(calculateTotal(scores.self)), x + 5, yPos + 7);
            x += 25;
            doc.text(String(visibility.class ? calculateTotal(scores.class) : 0), x + 5, yPos + 7);

            doc.save(`DRL_${student.id}_${currentPeriodId}.pdf`);
        } catch (e) {
            alert("Lỗi xuất PDF: " + (e as Error).message);
        } finally {
            setIsExporting(false);
        }
    }, [student, scoreData?.status, currentPeriodId, scores, visibility]);

    const renderInput = useCallback((c: any, type: 'self' | 'class') => {
        const editable = canEdit(type);
        let isVisible = type === 'self' || visibility[type as keyof typeof visibility];
        const val = isVisible ? (scores[type]?.[c.id] !== undefined ? scores[type]?.[c.id] : 0) : 0;

        return (
            <input type="number" min="0" max={c.max} value={val === 0 ? "0" : val.toString()}
                onChange={(e) => handleInputChange(c, e.target.value, type)} 
                disabled={!editable || !isVisible}
                onFocus={(e) => e.target.select()}
                className={`w-full text-center border rounded px-0 py-1 h-7 text-xs ${!editable || !isVisible ? 'bg-gray-100 border-transparent text-gray-500 cursor-not-allowed' : 'bg-white border-blue-300 focus:ring-1 focus:ring-blue-500'}`}
            />
        );
    }, [canEdit, visibility, scores, handleInputChange]);

    const renderProofCell = useCallback((c: any) => {
        if (!c.parent) return null;
        const proofUrl = proofs[c.id];
        const isUploading = uploadingId === c.id;
        const isStudentOwner = currentUser?.role === 'student';
        const canModifyProof = isStudentOwner && canEdit('self');

        let fileName = 'File';
        if (proofUrl) {
            try {
                const parts = proofUrl.split('/');
                const rawName = parts[parts.length - 1];
                const underscoreIndex = rawName.indexOf('_');
                fileName = underscoreIndex > -1 ? rawName.substring(underscoreIndex + 1) : rawName;
                if (fileName.length > 10) fileName = fileName.substring(0, 8) + '...';
            } catch { }
        }

        return (
            <div className="flex items-center justify-center gap-1">
                {isUploading ? (
                    <Loader2 size={14} className="animate-spin text-blue-500" />
                ) : proofUrl ? (
                    <div className="flex items-center gap-1">
                        <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setPreviewImage(proofUrl); }}
                            className="flex items-center gap-1 text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 px-2 py-1 rounded hover:bg-blue-100 transition-colors whitespace-nowrap">
                            <Eye size={12} /> {fileName}
                        </button>
                        {canModifyProof && (
                            <button type="button" onClick={(e) => { e.stopPropagation(); e.preventDefault(); handleRemoveProof(c.id); }}
                                className="text-red-400 hover:text-red-600 p-1"><Trash2 size={12} /></button>
                        )}
                    </div>
                ) : canModifyProof ? (
                    <button onClick={() => handleUploadClick(c.id)} className="text-gray-300 hover:text-blue-600 transition-colors"><Upload size={14} /></button>
                ) : (
                    <span className="text-gray-300 text-[10px] italic">--</span>
                )}
            </div>
        );
    }, [proofs, uploadingId, currentUser?.role, canEdit, handleRemoveProof, handleUploadClick]);

    const handleBack = useCallback(() => {
        navigate(currentUser?.role === 'student' ? '/' : '/drl', { state: { selectedClassId: student?.classId, selectedPeriodId: currentPeriodId } });
    }, [currentUser?.role, navigate, student?.classId, currentPeriodId]);

    if (!student) return <div>Loading...</div>;

    return (
        <div className="p-4 max-w-full">
            <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />

            {/* Image Preview Modal */}
            {previewImage && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4" onClick={() => setPreviewImage(null)}>
                    <div className="relative max-w-4xl w-full max-h-full bg-white rounded-lg overflow-hidden shadow-2xl flex flex-col" onClick={e => e.stopPropagation()}>
                        <div className="flex justify-between items-center p-3 border-b bg-gray-50">
                            <span className="font-bold text-gray-700">Xem minh chứng</span>
                            <div className="flex items-center gap-3">
                                <a href={previewImage} target="_blank" rel="noopener noreferrer" className="text-blue-600 text-sm hover:underline flex items-center gap-1">
                                    <ExternalLink size={14} /> Mở tab mới
                                </a>
                                <button onClick={() => setPreviewImage(null)} className="p-1 hover:bg-gray-200 rounded-full text-gray-500"><X size={20} /></button>
                            </div>
                        </div>
                        <div className="flex-1 p-4 bg-gray-100 flex items-center justify-center overflow-auto min-h-[300px]">
                            {imageError ? (
                                <div className="text-center">
                                    <div className="bg-red-50 p-4 rounded-full inline-block mb-3"><AlertTriangle className="text-red-500" size={32} /></div>
                                    <p className="text-red-600 font-bold">Không thể hiển thị ảnh này.</p>
                                    <p className="text-gray-500 text-sm mb-4">Có thể do định dạng file hoặc lỗi kết nối.</p>
                                    <a href={previewImage} target="_blank" rel="noopener noreferrer" className="bg-blue-600 text-white px-4 py-2 rounded font-bold inline-flex items-center gap-2 hover:bg-blue-700">
                                        <ExternalLink size={16} /> Thử mở trong tab mới
                                    </a>
                                </div>
                            ) : (
                                <img src={previewImage} alt="Proof" className="max-w-full max-h-[80vh] object-contain shadow-sm" referrerPolicy="no-referrer" onError={() => setImageError(true)} />
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* LOCKED WARNING */}
            {isLocked && (
                <div className="mb-4 bg-orange-50 border-l-4 border-orange-500 p-4 rounded-r shadow-sm flex items-start gap-3">
                    <Lock className="text-orange-500 shrink-0 mt-0.5" size={24} />
                    <div>
                        <h3 className="text-orange-800 font-bold text-lg">Đã khóa chỉnh sửa</h3>
                        <p className="text-orange-700">{lockReason}</p>
                        <p className="text-sm text-orange-600 mt-1">Bạn chỉ có thể xem điểm và minh chứng.</p>
                    </div>
                </div>
            )}

            {/* SUBMITTED WARNING */}
            {!isLocked && scoreData?.status === 'submitted' && currentUser?.role === 'student' && (
                <div className="mb-4 bg-blue-50 border-l-4 border-blue-500 p-4 rounded-r shadow-sm flex items-start gap-3">
                    <CheckCircle className="text-blue-500 shrink-0 mt-0.5" size={24} />
                    <div>
                        <h3 className="text-blue-800 font-bold text-lg">Đã nộp phiếu chấm</h3>
                        <p className="text-blue-700 text-sm">Bạn đã gửi phiếu chấm này. Để chỉnh sửa, vui lòng nhấn <b>"Hủy nộp"</b> bên dưới.</p>
                    </div>
                </div>
            )}

            <div className="flex flex-col md:flex-row items-start md:items-center gap-4 mb-4 justify-between">
                <div className="flex items-center gap-4 w-full md:w-auto">
                    {currentUser?.role !== 'student' && (
                        <button onClick={handleBack} className="group p-2.5 hover:bg-gradient-to-br hover:from-slate-100 hover:to-slate-200 bg-white border border-slate-200 rounded-xl shrink-0 shadow-sm hover:shadow transition-all">
                            <ArrowLeft size={20} className="text-slate-600 group-hover:text-slate-800 transition-colors" />
                        </button>
                    )}

                    <div className="flex-1">
                        <h1 className="text-xl md:text-2xl font-bold truncate bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">Chấm ĐRL: {student.lastName} {student.firstName}</h1>
                        <div className="flex flex-wrap items-center gap-2 text-sm text-gray-500 mt-1">
                            <span className="font-mono bg-gradient-to-br from-slate-100 to-slate-200 px-2 py-1 rounded-lg text-slate-700 font-semibold">{student.id}</span>
                            <span className="hidden sm:inline">•</span>
                            <div className="flex items-center gap-1.5 bg-blue-50 border border-blue-200 rounded-lg px-2 py-1">
                                <Calendar size={14} className="text-blue-600" />
                                <select value={currentPeriodId} onChange={(e) => navigate(`?period=${e.target.value}`, { replace: true })}
                                    className="bg-transparent border-none text-blue-700 text-xs font-bold focus:ring-0 focus:outline-none cursor-pointer">
                                    {periods.map(p => (<option key={p.id} value={p.id}>{p.name}</option>))}
                                </select>
                            </div>
                            <span className="hidden sm:inline">•</span>
                            <span className={`font-bold uppercase text-xs px-3 py-1 rounded-lg shadow-sm ${scoreData?.status === 'approved' ? 'bg-gradient-to-r from-green-500 to-emerald-500 text-white' : 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white'}`}>
                                {scoreData?.status || 'Mới tạo'}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Auto-Save Indicator */}
                {!isLocked && (
                    <div className="flex items-center gap-2 text-sm font-medium px-3 py-1.5 rounded-full bg-gray-50 border border-gray-100 whitespace-nowrap self-end md:self-auto">
                        {autoSaveStatus === 'saving' && (<><RefreshCw size={14} className="animate-spin text-blue-500" /><span className="text-blue-600">Đang lưu...</span></>)}
                        {autoSaveStatus === 'saved' && (<><CheckCircle size={14} className="text-green-500" /><span className="text-green-600">Đã tự động lưu</span></>)}
                        {autoSaveStatus === 'error' && (<><CloudOff size={14} className="text-red-500" /><span className="text-red-600">Lỗi lưu</span></>)}
                        {autoSaveStatus === 'idle' && (<><Cloud size={14} className="text-gray-400" /><span className="text-gray-400">Sẵn sàng</span></>)}
                    </div>
                )}
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-24 md:mb-6">
                <div className="hidden md:grid grid-cols-12 bg-gray-100/80 text-gray-700 font-bold text-xs uppercase p-3 border-b border-gray-200">
                    <div className="col-span-4 pl-2">Nội dung đánh giá</div>
                    <div className="col-span-1 text-center">Max</div>
                    <div className="col-span-2 text-center">Minh chứng</div>
                    <div className="col-span-5 grid grid-cols-2 gap-2 text-center"><div>SV</div><div>BCH</div></div>
                </div>

                <div className="divide-y divide-gray-100">
                    {CRITERIA.map(c => {
                        if (!c.parent) {
                            return (
                                <div key={c.id} className="bg-blue-50/50 p-3 md:px-4 flex flex-col md:flex-row md:items-center justify-between border-t border-blue-100 first:border-0">
                                    <div className="font-bold text-blue-900 text-sm md:w-1/3 mb-2 md:mb-0">{c.content}</div>
                                    <div className="flex items-center justify-between md:justify-end gap-2 md:gap-4 flex-1">
                                        <div className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded text-xs font-bold whitespace-nowrap">Max: {c.max}</div>
                                        <div className="grid grid-cols-2 gap-2 text-center text-xs font-medium w-full md:w-auto md:min-w-[160px]">
                                            <div className="bg-white/50 rounded py-1 border border-blue-100 text-gray-600" title="Tổng SV">{getGroupTotal(scores.self, c.id)}</div>
                                            <div className="bg-white/50 rounded py-1 border border-blue-100 text-purple-600" title="Tổng Lớp">{getGroupTotal(scores.class, c.id)}</div>
                                        </div>
                                    </div>
                                </div>
                            );
                        }

                        return (
                            <div key={c.id} className="p-3 md:px-4 md:grid md:grid-cols-12 md:items-center md:gap-4 hover:bg-gray-50 transition-colors group">
                                <div className="md:col-span-4 mb-3 md:mb-0">
                                    <p className="text-sm text-gray-800 leading-snug">{c.content}</p>
                                    <div className="md:hidden mt-1 flex items-center justify-between">
                                        <span className="text-[10px] text-gray-400 font-medium bg-gray-50 px-1.5 py-0.5 rounded border">Max: {c.max}</span>
                                        <div className="md:hidden">{renderProofCell(c)}</div>
                                    </div>
                                </div>

                                <div className="hidden md:block col-span-1 text-center text-gray-400 text-xs font-bold">{c.max}</div>
                                <div className="hidden md:flex col-span-2 justify-center">{renderProofCell(c)}</div>

                                <div className="md:col-span-5 grid grid-cols-2 gap-2 md:gap-4">
                                    <div className="flex flex-col items-end md:items-stretch pr-1 md:pr-0">
                                        <label className="md:hidden text-[10px] text-center text-gray-400 font-bold uppercase mb-1">SV</label>
                                        <div className="w-12 md:w-full">{renderInput(c, 'self')}</div>
                                    </div>

                                    <div className="flex flex-col items-start md:items-stretch pl-1 md:pl-0">
                                        <label className="md:hidden text-[10px] text-center text-purple-400 font-bold uppercase mb-1">Lớp</label>
                                        <div className="flex items-center gap-1">
                                            <div className="w-12 md:w-full">{renderInput(c, 'class')}</div>
                                            {canEdit('class') && currentUser?.role !== 'student' && (
                                                <>
                                                    <button onClick={() => handleApproveOrReject(c, 'approve')}
                                                        title={scores.class[c.id] === (scores.self[c.id] || 0) && scores.class[c.id] > 0 ? 'Ấn lại để hủy duyệt' : 'Duyệt điểm SV'}
                                                        className={`p-2 md:p-1.5 rounded-lg transition-all shadow-sm border-2 ml-[3mm] ${scores.class[c.id] === (scores.self[c.id] || 0) && scores.class[c.id] > 0 ? 'bg-gradient-to-br from-green-500 to-emerald-500 text-white border-green-600 ring-2 ring-green-200 shadow-md' : 'bg-white text-green-600 border-green-300 hover:bg-green-50 hover:border-green-400'}`}>
                                                        <Check className="w-[18px] h-[18px] md:w-[14px] md:h-[14px]" strokeWidth={3} />
                                                    </button>
                                                    <button onClick={() => handleApproveOrReject(c, 'reject')}
                                                        title={scores.class[c.id] === 0 ? 'Ấn lại để hủy từ chối' : 'Từ chối (set 0)'}
                                                        className={`p-2 md:p-1.5 rounded-lg transition-all shadow-sm border-2 ${scores.class[c.id] === 0 ? 'bg-gradient-to-br from-red-500 to-pink-500 text-white border-red-600 ring-2 ring-red-200 shadow-md' : 'bg-white text-red-600 border-red-300 hover:bg-red-50 hover:border-red-400'}`}>
                                                        <X className="w-[18px] h-[18px] md:w-[14px] md:h-[14px]" strokeWidth={3} />
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}

                    {/* TOTAL FOOTER */}
                    <div className="bg-gradient-to-r from-orange-50 to-yellow-50 p-4 border-t-2 border-orange-200">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <div className="bg-orange-100 p-2 rounded-full text-orange-600"><Award size={24} /></div>
                                <div><h3 className="font-bold text-gray-900 text-base">TỔNG KẾT</h3><p className="text-xs text-gray-500">Điểm tối đa: 100</p></div>
                            </div>

                            <div className="grid grid-cols-2 gap-2 md:gap-6 flex-1 md:max-w-2xl">
                                {[
                                    { label: 'SV Chấm', score: calculateTotal(scores.self), color: 'text-gray-800', bg: 'bg-white', show: true },
                                    { label: 'Lớp Chấm', score: calculateTotal(scores.class), color: 'text-blue-700', bg: 'bg-blue-50', show: visibility.class, action: { role: ['admin', 'monitor'], handler: handleApproveClass, color: 'bg-blue-600' } }
                                ].map((item, idx) => (
                                    <div key={idx} className={`flex flex-col items-center p-2 rounded-lg border border-transparent ${item.show ? item.bg : 'opacity-50'}`}>
                                        <span className="text-[10px] text-gray-500 uppercase font-bold mb-1 whitespace-nowrap">{item.label}</span>
                                        <span className={`text-xl font-extrabold ${item.color}`}>{item.show ? item.score : '-'}</span>
                                        {item.show && item.action && !isLocked && item.action.role.includes(currentUser?.role || '') && (
                                            <button onClick={item.action.handler} className={`mt-1 ${item.action.color} text-white px-2 py-0.5 rounded text-[10px] font-bold shadow-sm hover:brightness-110 active:scale-95 transition-all w-full`}>Duyệt All</button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="mt-4 flex flex-wrap justify-end gap-2 md:gap-3 sticky bottom-0 bg-gradient-to-r from-white/95 to-slate-50/95 backdrop-blur-sm p-3 md:p-4 border-t border-slate-200 shadow-lg rounded-t-xl">
                <button onClick={handleExportPDF} disabled={isExporting} className="px-4 py-2.5 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl hover:from-purple-700 hover:to-pink-700 text-sm font-bold flex items-center gap-2 mr-auto shadow-md hover:shadow-lg transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100">
                    {isExporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />} <span className="hidden md:inline">Xuất Phiếu PDF</span><span className="md:hidden">PDF</span>
                </button>

                {currentUser?.role === 'student' && scoreData?.status === 'submitted' && (
                    <button onClick={handleUnsubmit} className="px-4 py-2.5 bg-gradient-to-r from-yellow-400 to-orange-400 text-white rounded-xl hover:from-yellow-500 hover:to-orange-500 text-sm font-bold flex items-center gap-2 shadow-md hover:shadow-lg transition-all transform hover:scale-105">
                        <Undo2 size={16} /> <span className="hidden sm:inline">Hủy nộp (Sửa lại)</span><span className="sm:hidden">Hủy nộp</span>
                    </button>
                )}

                <button onClick={() => handleSave(false)} disabled={isLocked} className="px-4 py-2.5 bg-white border-2 border-slate-300 text-slate-700 rounded-xl hover:bg-slate-50 hover:border-slate-400 text-sm font-bold transition-all shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed">Lưu nháp</button>

                {canEdit(currentUser?.role === 'monitor' ? 'class' : 'self') && (
                    <button onClick={() => handleSave(true)} disabled={isLocked} className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-xl hover:from-blue-700 hover:to-cyan-700 text-sm font-bold flex items-center gap-2 disabled:from-gray-400 disabled:to-gray-400 shadow-md hover:shadow-lg transition-all transform hover:scale-105 disabled:cursor-not-allowed disabled:hover:scale-100">
                        <CheckCircle size={16} /> Lưu & Gửi
                    </button>
                )}
            </div>
        </div>
    );
};

export default DRLForm;
